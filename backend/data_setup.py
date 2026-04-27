import torch
from torchvision import datasets, transforms
from torch.utils.data import DataLoader, Subset
import os

def get_data_setup_info():
    """
    Detects the training device and defines standard transforms.
    """
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    
    # ImageNet normalization as requested: [0.485, 0.456, 0.406], [0.229, 0.224, 0.225]
    data_transforms = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    ])
    
    return device, data_transforms

import requests
from tqdm import tqdm

def manual_download_food101(data_dir):
    """
    Manually downloads the Food-101 dataset with a custom tqdm progress bar.
    Verified URL: http://data.vision.ee.ethz.ch/cvl/food-101.tar.gz
    """
    url = "http://data.vision.ee.ethz.ch/cvl/food-101.tar.gz"
    tar_path = os.path.join(data_dir, "food-101.tar.gz")
    
    if os.path.exists(tar_path):
        print(f"Dataset archive already exists at {tar_path}. Skipping download.")
        return

    print(f"Starting manual download from: {url}")
    response = requests.get(url, stream=True)
    total_size = int(response.headers.get('content-length', 0))
    block_size = 1024 # 1 Kibibyte
    
    progress_bar = tqdm(total=total_size, unit='iB', unit_scale=True, desc="Downloading Food-101")
    
    with open(tar_path, 'wb') as file:
        for data in response.iter_content(block_size):
            progress_bar.update(len(data))
            file.write(data)
    
    progress_bar.close()
    
    if total_size != 0 and progress_bar.n != total_size:
        print("ERROR: Download incomplete or failed.")
        os.remove(tar_path)
    else:
        print(f"Download complete: {tar_path}")

def create_dataloaders(
    data_dir="./data",
    batch_size=32,
    subset_size=None
):
    """
    Sets up Food-101 DataLoaders for training and testing.
    
    Args:
        data_dir (str): Directory where dataset will be stored.
        batch_size (int): Recommened 16 or 32.
        subset_size (int): Optional limit for faster training/testing.
        
    Returns:
        tuple: (train_loader, test_loader, train_data, test_data)
    """
    device, data_transforms = get_data_setup_info()
    
    # Ensure data directory exists
    os.makedirs(data_dir, exist_ok=True)
    
    # Manual download for visible progress bar
    manual_download_food101(data_dir)
    
    # Load training and test splits
    # download=True will extract if already present (tar.gz) or download if missing
    train_data = datasets.Food101(
        root=data_dir,
        split="train",
        download=True,
        transform=data_transforms
    )
    
    test_data = datasets.Food101(
        root=data_dir,
        split="test",
        download=True,
        transform=data_transforms
    )
    
    # Handle subsetting if provided (for faster iteration)
    if subset_size is not None:
        # Using Subset allows us to limit the data without reloading or re-downloading
        train_max = min(subset_size, len(train_data))
        test_max = min(subset_size // 4, len(test_data)) # Proportional test subset
        
        train_indices = list(range(train_max))
        test_indices = list(range(test_max))
        
        train_data = Subset(train_data, train_indices)
        test_data = Subset(test_data, test_indices)

    # Create DataLoaders
    # Shuffle=True for training, False for testing as requested
    train_loader = DataLoader(
        train_data,
        batch_size=batch_size,
        shuffle=True,
        num_workers=2,
        pin_memory=(device.type == "cuda")
    )
    
    test_loader = DataLoader(
        test_data,
        batch_size=batch_size,
        shuffle=False,
        num_workers=2,
        pin_memory=(device.type == "cuda")
    )
    
    return train_loader, test_loader, train_data, test_data

if __name__ == "__main__":
    # Settings
    SUBSET_LIMIT = 5000 
    BATCH_SIZE = 32
    
    # Get the directory where the script is located
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))
    data_path = os.path.join(BASE_DIR, "data")
    
    # Detect GPU
    device, _ = get_data_setup_info()
    print(f"Device detected: {device}")
    
    print(f"Loading Food-101 dataset (subset limit: {SUBSET_LIMIT})...")
    train_loader, test_loader, train_dataset, test_dataset = create_dataloaders(
        data_dir=data_path,
        subset_size=SUBSET_LIMIT,
        batch_size=BATCH_SIZE
    )
    
    # Access classes from the original dataset (behind Subset if used)
    if isinstance(train_dataset, Subset):
        class_names = train_dataset.dataset.classes
    else:
        class_names = train_dataset.classes
        
    # Print dataset info summary
    print("\n" + "="*40)
    print("FOOD-101 DATASET SETUP COMPLETE")
    print("="*40)
    print(f"Number of classes:   {len(class_names)} (expected 101)")
    print(f"Training images:     {len(train_dataset)}")
    print(f"Test images:         {len(test_dataset)}")
    print(f"Batch size:          {BATCH_SIZE}")
    print(f"Data root:           ./data/food101")
    print("-" * 40)
    print(f"Sample classes:      {', '.join(class_names[:5])}...")
    print("="*40)
    print("\nDataLoaders are ready for training/inference.")
