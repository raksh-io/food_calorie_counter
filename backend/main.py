import os
import io
import shutil
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn
from PIL import Image

import torch
import torch.nn as nn
import torchvision.models as models
import torchvision.transforms as transforms

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

NUTRITION_MAP = {
    "apple_pie": {"calories": 237, "protein": 2, "carbs": 34, "fat": 11},
    "baby_back_ribs": {"calories": 360, "protein": 22, "carbs": 12, "fat": 25},
    "baklava": {"calories": 400, "protein": 6, "carbs": 40, "fat": 25},
    "beef_carpaccio": {"calories": 155, "protein": 28, "carbs": 1, "fat": 4},
    "beef_tartare": {"calories": 200, "protein": 20, "carbs": 2, "fat": 12},
    "beet_salad": {"calories": 80, "protein": 2, "carbs": 10, "fat": 4},
    "beignets": {"calories": 320, "protein": 5, "carbs": 45, "fat": 15},
    "bibimbap": {"calories": 140, "protein": 5, "carbs": 22, "fat": 4},
    "bread_pudding": {"calories": 300, "protein": 6, "carbs": 42, "fat": 12},
    "breakfast_burrito": {"calories": 220, "protein": 11, "carbs": 20, "fat": 11},
    "bruschetta": {"calories": 180, "protein": 4, "carbs": 18, "fat": 10},
    "caesar_salad": {"calories": 190, "protein": 4, "carbs": 8, "fat": 16},
    "cannoli": {"calories": 250, "protein": 5, "carbs": 30, "fat": 12},
    "caprese_salad": {"calories": 140, "protein": 8, "carbs": 4, "fat": 10},
    "carrot_cake": {"calories": 415, "protein": 4, "carbs": 48, "fat": 23},
    "ceviche": {"calories": 100, "protein": 15, "carbs": 5, "fat": 2},
    "cheese_plate": {"calories": 350, "protein": 22, "carbs": 4, "fat": 28},
    "cheesecake": {"calories": 321, "protein": 5, "carbs": 25, "fat": 22},
    "chicken_curry": {"calories": 140, "protein": 12, "carbs": 8, "fat": 7},
    "chicken_quesadilla": {"calories": 290, "protein": 15, "carbs": 25, "fat": 15},
    "chicken_wings": {"calories": 290, "protein": 20, "carbs": 0, "fat": 22},
    "chocolate_cake": {"calories": 370, "protein": 4, "carbs": 50, "fat": 18},
    "chocolate_mousse": {"calories": 225, "protein": 4, "carbs": 18, "fat": 16},
    "churros": {"calories": 360, "protein": 4, "carbs": 55, "fat": 14},
    "clam_chowder": {"calories": 85, "protein": 3, "carbs": 9, "fat": 4},
    "club_sandwich": {"calories": 240, "protein": 12, "carbs": 24, "fat": 10},
    "crab_cakes": {"calories": 200, "protein": 15, "carbs": 10, "fat": 11},
    "creme_brulee": {"calories": 300, "protein": 4, "carbs": 25, "fat": 20},
    "croque_madame": {"calories": 280, "protein": 14, "carbs": 24, "fat": 14},
    "cup_cakes": {"calories": 305, "protein": 3, "carbs": 45, "fat": 14},
    "deviled_eggs": {"calories": 200, "protein": 10, "carbs": 2, "fat": 17},
    "donuts": {"calories": 452, "protein": 5, "carbs": 51, "fat": 25},
    "dumplings": {"calories": 110, "protein": 5, "carbs": 15, "fat": 4},
    "edamame": {"calories": 121, "protein": 12, "carbs": 10, "fat": 5},
    "eggs_benedict": {"calories": 210, "protein": 10, "carbs": 12, "fat": 14},
    "escargots": {"calories": 90, "protein": 15, "carbs": 2, "fat": 2},
    "falafel": {"calories": 333, "protein": 13, "carbs": 31, "fat": 17},
    "filet_mignon": {"calories": 260, "protein": 26, "carbs": 0, "fat": 17},
    "fish_and_chips": {"calories": 250, "protein": 12, "carbs": 25, "fat": 12},
    "foie_gras": {"calories": 462, "protein": 11, "carbs": 4, "fat": 43},
    "french_fries": {"calories": 312, "protein": 3, "carbs": 41, "fat": 15},
    "french_onion_soup": {"calories": 60, "protein": 2, "carbs": 8, "fat": 2},
    "french_toast": {"calories": 229, "protein": 8, "carbs": 25, "fat": 11},
    "fried_calamari": {"calories": 175, "protein": 15, "carbs": 10, "fat": 8},
    "fried_rice": {"calories": 163, "protein": 4, "carbs": 30, "fat": 3},
    "frozen_yogurt": {"calories": 159, "protein": 5, "carbs": 25, "fat": 4},
    "garlic_bread": {"calories": 350, "protein": 8, "carbs": 45, "fat": 15},
    "gnocchi": {"calories": 133, "protein": 3, "carbs": 28, "fat": 1},
    "greek_salad": {"calories": 100, "protein": 3, "carbs": 5, "fat": 8},
    "grilled_cheese_sandwich": {"calories": 330, "protein": 12, "carbs": 30, "fat": 18},
    "grilled_salmon": {"calories": 206, "protein": 22, "carbs": 0, "fat": 13},
    "guacamole": {"calories": 160, "protein": 2, "carbs": 8, "fat": 15},
    "gyoza": {"calories": 210, "protein": 8, "carbs": 20, "fat": 10},
    "hamburger": {"calories": 295, "protein": 15, "carbs": 24, "fat": 14},
    "hot_and_sour_soup": {"calories": 40, "protein": 3, "carbs": 5, "fat": 1},
    "hot_dog": {"calories": 290, "protein": 10, "carbs": 18, "fat": 20},
    "huevos_rancheros": {"calories": 150, "protein": 8, "carbs": 12, "fat": 8},
    "hummus": {"calories": 166, "protein": 8, "carbs": 14, "fat": 9},
    "ice_cream": {"calories": 207, "protein": 3, "carbs": 23, "fat": 11},
    "lasagna": {"calories": 135, "protein": 8, "carbs": 15, "fat": 5},
    "lobster_bisque": {"calories": 100, "protein": 4, "carbs": 6, "fat": 7},
    "lobster_roll_sandwich": {"calories": 250, "protein": 12, "carbs": 20, "fat": 14},
    "macaroni_and_cheese": {"calories": 164, "protein": 6, "carbs": 20, "fat": 7},
    "macarons": {"calories": 450, "protein": 8, "carbs": 55, "fat": 22},
    "miso_soup": {"calories": 35, "protein": 3, "carbs": 3, "fat": 1},
    "mussels": {"calories": 86, "protein": 12, "carbs": 3, "fat": 2},
    "nachos": {"calories": 300, "protein": 10, "carbs": 25, "fat": 18},
    "omelette": {"calories": 154, "protein": 12, "carbs": 1, "fat": 11},
    "onion_rings": {"calories": 400, "protein": 4, "carbs": 40, "fat": 25},
    "oysters": {"calories": 68, "protein": 7, "carbs": 3, "fat": 2},
    "pad_thai": {"calories": 160, "protein": 6, "carbs": 28, "fat": 3},
    "paella": {"calories": 160, "protein": 8, "carbs": 20, "fat": 5},
    "pancakes": {"calories": 227, "protein": 6, "carbs": 38, "fat": 5},
    "panna_cotta": {"calories": 280, "protein": 5, "carbs": 25, "fat": 18},
    "peking_duck": {"calories": 337, "protein": 15, "carbs": 15, "fat": 25},
    "pho": {"calories": 120, "protein": 8, "carbs": 15, "fat": 3},
    "pizza": {"calories": 266, "protein": 11, "carbs": 33, "fat": 10},
    "pork_chop": {"calories": 231, "protein": 24, "carbs": 0, "fat": 14},
    "poutine": {"calories": 250, "protein": 8, "carbs": 25, "fat": 14},
    "prime_rib": {"calories": 360, "protein": 22, "carbs": 0, "fat": 30},
    "pulled_pork_sandwich": {"calories": 270, "protein": 15, "carbs": 25, "fat": 12},
    "ramen": {"calories": 150, "protein": 6, "carbs": 20, "fat": 4},
    "ravioli": {"calories": 200, "protein": 8, "carbs": 28, "fat": 6},
    "red_velvet_cake": {"calories": 360, "protein": 5, "carbs": 45, "fat": 18},
    "risotto": {"calories": 160, "protein": 4, "carbs": 25, "fat": 5},
    "samosa": {"calories": 262, "protein": 4, "carbs": 32, "fat": 14},
    "sashimi": {"calories": 130, "protein": 22, "carbs": 0, "fat": 4},
    "scallops": {"calories": 111, "protein": 20, "carbs": 3, "fat": 1},
    "seaweed_salad": {"calories": 45, "protein": 1, "carbs": 8, "fat": 1},
    "shrimp_and_grits": {"calories": 140, "protein": 12, "carbs": 15, "fat": 4},
    "spaghetti_bolognese": {"calories": 130, "protein": 6, "carbs": 15, "fat": 5},
    "spaghetti_carbonara": {"calories": 220, "protein": 8, "carbs": 20, "fat": 12},
    "spring_rolls": {"calories": 150, "protein": 4, "carbs": 20, "fat": 6},
    "steak": {"calories": 271, "protein": 25, "carbs": 0, "fat": 19},
    "strawberry_shortcake": {"calories": 250, "protein": 4, "carbs": 35, "fat": 10},
    "sushi": {"calories": 143, "protein": 5, "carbs": 30, "fat": 1},
    "tacos": {"calories": 226, "protein": 10, "carbs": 20, "fat": 12},
    "takoyaki": {"calories": 170, "protein": 6, "carbs": 22, "fat": 6},
    "tiramisu": {"calories": 300, "protein": 4, "carbs": 30, "fat": 18},
    "tuna_tartare": {"calories": 160, "protein": 22, "carbs": 2, "fat": 6},
    "waffles": {"calories": 291, "protein": 6, "carbs": 32, "fat": 15},
    "biryani": {"calories": 250, "protein": 6, "carbs": 35, "fat": 10},
    "chapati": {"calories": 104, "protein": 3, "carbs": 20, "fat": 1},
    "dosa": {"calories": 168, "protein": 4, "carbs": 27, "fat": 5},
    "idli": {"calories": 58, "protein": 2, "carbs": 12, "fat": 0},
    "paneer_butter_masala": {"calories": 362, "protein": 12, "carbs": 14, "fat": 26},
    "poha": {"calories": 254, "protein": 5, "carbs": 42, "fat": 8},
    "gulab_jamun": {"calories": 298, "protein": 4, "carbs": 38, "fat": 14}
}
# 1. Model Setup
import json
# Dynamic class loading
class_names = []
if os.path.exists("classes.json"):
    with open("classes.json", "r") as f:
        class_names = json.load(f)
elif os.path.exists("classes.txt"):
    with open("classes.txt", "r") as f:
        class_names = [line.strip() for line in f.readlines() if line.strip()]
else:
    print("Warning: Class definition file not found.")

num_classes = len(class_names)

print(f"Detected {num_classes} classes and initializing ResNet18 model...")
model = models.resnet18(weights=None)
model.fc = nn.Linear(model.fc.in_features, num_classes)

try:
    # Prioritize the combined model if it exists
    weights_path = "food_combined_model.pth" if os.path.exists("food_combined_model.pth") else "food101_model.pth"
    
    if os.path.exists(weights_path):
        model.load_state_dict(torch.load(weights_path, map_location=torch.device('cpu')))
        print(f"Model weights ({weights_path}) loaded successfully!")
    else:
        print(f"Warning: No weight files found ({weights_path}).")
except Exception as e:
    print(f"Error loading model weights: {e}")

model.eval()

# 2. Image Preprocessing
preprocess_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])

class FeedbackItem(BaseModel):
    filename: str
    correct_label: str

@app.get("/")
def read_root():
    return {"message": "API Working"}

@app.get("/classes")
def get_classes():
    return {"classes": class_names}

@app.post("/predict")
async def predict(file: UploadFile = File(...), portion: float = 100.0):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file uploaded")
        
    try:
        # Read the image bytes directly into memory
        image_bytes = await file.read()
        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        
        # Save the uploaded file temporarily as previously requested
        file_location = os.path.join(UPLOAD_DIR, file.filename)
        with open(file_location, "wb") as f:
            f.write(image_bytes)
            
        # 3. Prediction Logic
        input_tensor = preprocess_transform(image)
        input_batch = input_tensor.unsqueeze(0) # (1, 3, 224, 224)

        with torch.no_grad():
            outputs = model(input_batch)
            
        # Calculate probabilities from logits
        probabilities = torch.nn.functional.softmax(outputs[0], dim=0)
        
        # Get the top 3 predictions
        top3_prob, top3_catid = torch.topk(probabilities, 3)
        top_confidence_val = round(top3_prob[0].item(), 2)
        top_food = class_names[top3_catid[0]]
        
        # 4. Threshold & Prediction Logic
        if top_confidence_val < 0.5:
            top_food = "unknown_food"

        predictions = []
        for i in range(top3_prob.size(0)):
            food_name = class_names[top3_catid[i]]
            conf = round(top3_prob[i].item(), 2)
            predictions.append({"food": food_name, "confidence": conf})

        response = {
            "food": top_food,
            "confidence": top_confidence_val,
            "predictions": predictions
        }

        if top_food in NUTRITION_MAP:
            base_macros = NUTRITION_MAP[top_food]
            # Scaling based on portion (per 100g base)
            ratio = portion / 100.0
            
            response["calories"] = round(base_macros["calories"] * ratio, 2)
            response["protein"] = round(base_macros["protein"] * ratio, 2)
            response["carbs"] = round(base_macros["carbs"] * ratio, 2)
            response["fat"] = round(base_macros["fat"] * ratio, 2)
            
            # Requirement 6: Accuracy improvement with ranges (+/- 10%)
            range_margin = 0.1
            response["calories_range"] = {
                "min": round(response["calories"] * (1 - range_margin), 1),
                "max": round(response["calories"] * (1 + range_margin), 1)
            }
        else:
            response["calories"] = None
            response["protein"] = None
            response["carbs"] = None
            response["fat"] = None
            response["message"] = "nutrition not available"
            response["calories_range"] = None

        response["filename"] = file.filename

        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/feedback")
def submit_feedback(item: FeedbackItem):
    try:
        source_path = os.path.join(UPLOAD_DIR, item.filename)
        if not os.path.exists(source_path):
            raise HTTPException(status_code=404, detail="Original image not found")
            
        # Create correct label dir
        corrections_dir = os.path.join("corrections", item.correct_label)
        os.makedirs(corrections_dir, exist_ok=True)
        
        # Move file
        target_path = os.path.join(corrections_dir, item.filename)
        shutil.move(source_path, target_path)
        
        return {"status": "success", "message": f"Image moved to {corrections_dir}"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
