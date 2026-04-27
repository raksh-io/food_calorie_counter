# -*- coding: utf-8 -*-
"""
Food Calorie Estimator - Training Module
Re-syncing with IDE analyzer.
"""

import os
import sys
import json
from typing import List, Tuple, Any

import torch
import torch.nn as nn
import torch.optim as optim
import glob
import re
from torchvision import models, datasets, transforms
from torch.utils.data import DataLoader, Subset, ConcatDataset

# Ensure local module visibility
CURRENT_PATH: str = os.path.dirname(os.path.abspath(__file__))
if CURRENT_PATH not in sys.path:
    sys.path.append(CURRENT_PATH)

from data_setup import get_data_setup_info

# Configuration Constants
LR: float = 0.0001
EPOCHS: int = 30
BATCH_SIZE: int = 16

class ClassOffsetDataset(torch.utils.data.Dataset):
    """Dataset wrapper to handle class label offsetting for combined training."""
    def __init__(self, dataset: Any, offset: int) -> None:
        self.dataset: Any = dataset
        self.offset: int = offset
        self.classes: List[str] = getattr(dataset, "classes", [])

    def __getitem__(self, index: int) -> Tuple[torch.Tensor, int]:
        image, label = self.dataset[index]
        return image, int(label + self.offset)

    def __len__(self) -> int:
        return len(self.dataset)

def get_latest_checkpoint(checkpoint_dir: str) -> str:
    """Finds the path to the most recent checkpoint file."""
    if not os.path.exists(checkpoint_dir):
        return None
    files = glob.glob(os.path.join(checkpoint_dir, "checkpoint_epoch_*.pth"))
    if not files:
        return None
    
    # Sort by epoch number extracted from filename
    def extract_epoch(filename):
        match = re.search(r"checkpoint_epoch_(\d+).pth", filename)
        return int(match.group(1)) if match else -1
        
    return max(files, key=extract_epoch)

def main() -> None:
    """Entry point for the training execution."""
    # 1. Device Context
    active_device: torch.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Linter sync active. Device: {active_device}")
    
    if active_device.type == "cuda":
        print(f"GPU Hardware: {torch.cuda.get_device_name(0)}")

    # 2. Path Resolution
    script_path: str = os.path.dirname(os.path.abspath(__file__))
    food101_root: str = os.path.join(script_path, "data")
    project_root: str = os.path.dirname(script_path)
    indian_root: str = os.path.join(project_root, "data", "indian_food")
    
    # 3. Resource Loading
    _, food101_transforms = get_data_setup_info()

    print("Building ResNet backbone...")
    food_model: models.ResNet = models.resnet18(weights=None)
    
    checkpoint_dir: str = os.path.join(script_path, "checkpoints")
    os.makedirs(checkpoint_dir, exist_ok=True)
    
    latest_checkpoint = get_latest_checkpoint(checkpoint_dir)
    start_epoch: int = 0
    resume_checkpoint_data = None
    ckpt_num_classes: int = 0

    if latest_checkpoint:
        print(f"Detected existing checkpoint: {latest_checkpoint}")
        resume_checkpoint_data = torch.load(latest_checkpoint, map_location=active_device)
        start_epoch = resume_checkpoint_data['epoch'] + 1
        
        # Backward compatibility for checkpoints without 'num_classes'
        if 'num_classes' in resume_checkpoint_data:
            ckpt_num_classes = resume_checkpoint_data['num_classes']
        else:
            # Infer from fc layer in model_state_dict
            ckpt_num_classes = resume_checkpoint_data['model_state_dict']['fc.weight'].shape[0]
            print(f"Note: 'num_classes' missing in checkpoint, inferred {ckpt_num_classes} from weights.")
            
        food_model.fc = nn.Linear(food_model.fc.in_features, ckpt_num_classes)
        food_model.load_state_dict(resume_checkpoint_data['model_state_dict'])
        print(f"Resuming from Epoch {start_epoch}")
    else:
        saved_weights: str = os.path.join(script_path, "food101_model.pth")
        if os.path.exists(saved_weights):
            print(f"Loading base weights: {saved_weights}")
            food_model.load_state_dict(torch.load(saved_weights, map_location=active_device))
        else:
            print("Notice: Starting from ImageNet defaults.")
            food_model = models.resnet18(weights="DEFAULT")
            food_model.fc = nn.Linear(food_model.fc.in_features, 101)

    # 4. Multi-Source Dataset Aggregation
    print("Fetching training samples...")
    food101_data: datasets.Food101 = datasets.Food101(root=food101_root, split="train", download=True, transform=food101_transforms)
    food101_indices = list(range(min(10000, len(food101_data))))
    food_set: Subset = Subset(food101_data, food101_indices)
    
    active_dataset: Any = food_set
    active_classes: List[str] = food101_data.classes
    
    if os.path.exists(indian_root):
        print(f"Adding Indian dataset from: {indian_root}")
        indian_data: datasets.ImageFolder = datasets.ImageFolder(root=indian_root, transform=food101_transforms)
        
        # Merge with offset to prevent overlap
        labeled_indian: ClassOffsetDataset = ClassOffsetDataset(indian_data, offset=len(active_classes))
        active_dataset = ConcatDataset([active_dataset, labeled_indian])
        active_classes = active_classes + indian_data.classes
    else:
        print("Warning: Indian dataset folder missing.")

    total_classes: int = len(active_classes)
    print(f"Final Class Count: {total_classes}")

    # 5. Final Architecture Alignment
    # Update FC layer if classes changed or if starting fresh
    if food_model.fc.out_features != total_classes:
        print(f"Adjusting output layer: {food_model.fc.out_features} -> {total_classes}")
        food_model.fc = nn.Linear(food_model.fc.in_features, total_classes)
        
    food_model = food_model.to(active_device)

    # 6. Fine-Tuning Policy
    for p in food_model.parameters():
        p.requires_grad = False
    for layer in [food_model.layer4, food_model.fc]:
        for p in layer.parameters():
            p.requires_grad = True

    # 7. Optimizer & Flow Control
    train_loader: DataLoader = DataLoader(
        active_dataset, 
        batch_size=BATCH_SIZE, 
        shuffle=True, 
        num_workers=2, 
        pin_memory=(active_device.type == "cuda")
    )
    
    loss_metric: nn.CrossEntropyLoss = nn.CrossEntropyLoss()
    trainer_opt: optim.Adam = optim.Adam([p for p in food_model.parameters() if p.requires_grad], lr=LR)
    
    if resume_checkpoint_data and 'optimizer_state_dict' in resume_checkpoint_data:
        # Check if we can safely load the optimizer state
        # If the number of classes changed, the FC layer parameters in the optimizer will mismatch
        if ckpt_num_classes == total_classes:
            print("Restoring optimizer state...")
            trainer_opt.load_state_dict(resume_checkpoint_data['optimizer_state_dict'])
        else:
            print(f"Notice: Class count changed ({ckpt_num_classes} -> {total_classes}). Skipping optimizer state restoration for stability.")

    # 8. Training Implementation
    print(f"\nFine-tuning for {EPOCHS} Epochs starting from {start_epoch}...")
    for epoch in range(start_epoch, EPOCHS):
        food_model.train()
        running_sum: float = 0.0
        
        for idx, (img, target) in enumerate(train_loader):
            img, target = img.to(active_device), target.to(active_device)
            
            trainer_opt.zero_grad()
            prediction: torch.Tensor = food_model(img)
            cost: torch.Tensor = loss_metric(prediction, target)
            cost.backward()
            trainer_opt.step()
            
            running_sum += cost.item()
            
            if (idx + 1) % 50 == 0:
                print(f"  [Epoch {epoch+1}] Batch {idx+1} - Loss: {cost.item():.4f}")
        
        avg_loss = running_sum/len(train_loader)
        print(f"Epoch {epoch+1} finished. Avg Loss: {avg_loss:.4f}")
        
        # Save per-epoch checkpoint
        checkpoint_path = os.path.join(checkpoint_dir, f"checkpoint_epoch_{epoch}.pth")
        torch.save({
            'epoch': epoch,
            'model_state_dict': food_model.state_dict(),
            'optimizer_state_dict': trainer_opt.state_dict(),
            'loss': avg_loss,
            'num_classes': total_classes,
            'classes': active_classes
        }, checkpoint_path)
        print(f"Checkpoint saved: {checkpoint_path}")

    # 9. Persistence
    model_export_path: str = os.path.join(script_path, "food_combined_model.pth")
    torch.save(food_model.state_dict(), model_export_path)
    
    with open(os.path.join(script_path, "classes.json"), "w") as class_storage:
        json.dump(active_classes, class_storage, indent=4)
        
    print(f"Training finalized. Artifacts saved to {script_path}")

if __name__ == "__main__":
    main()
