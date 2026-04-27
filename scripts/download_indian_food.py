import os
import shutil
from icrawler.builtin import BingImageCrawler
from PIL import Image

def setup_directories(base_dir, classes):
    """Ensure the directory structure exists without wiping it."""
    if not os.path.exists(base_dir):
        os.makedirs(base_dir)
    for food in classes:
        os.makedirs(os.path.join(base_dir, food), exist_ok=True)

def download_images(base_dir, food, limit=80, keyword=None):
    """Download images for a specific food class."""
    save_dir = os.path.join(base_dir, food)
    search_query = keyword if keyword else f"{food} indian food"
    print(f"\nCrawling for: {search_query}...")
    crawler = BingImageCrawler(storage={'root_dir': save_dir})
    crawler.crawl(keyword=search_query, max_num=limit)

def clean_and_standardize(base_dir, food):
    """Remove corrupt images and rename everything to food_N.ext format."""
    save_dir = os.path.join(base_dir, food)
    files = os.listdir(save_dir)
    
    # 1. Clean round: open and verify all images
    for filename in files:
        file_path = os.path.join(save_dir, filename)
        if os.path.isdir(file_path): continue
        
        try:
            with Image.open(file_path) as img:
                img.verify()
            ext = os.path.splitext(filename)[1].lower()
            if ext not in ['.jpg', '.jpeg', '.png']:
                os.remove(file_path)
        except:
            if os.path.exists(file_path):
                os.remove(file_path)

    # 2. Sequential Rename round
    remaining_files = os.listdir(save_dir)
    # Use a temp prefix to avoid collisions during the rename process
    for i, filename in enumerate(remaining_files):
        ext = os.path.splitext(filename)[1].lower()
        old_path = os.path.join(save_dir, filename)
        new_path = os.path.join(save_dir, f"tmp_{i}_{filename}")
        os.rename(old_path, new_path)
    
    final_files = os.listdir(save_dir)
    for i, filename in enumerate(final_files):
        ext = os.path.splitext(filename)[1].lower()
        if not ext: ext = ".jpg" # fallback
        old_path = os.path.join(save_dir, filename)
        new_path = os.path.join(save_dir, f"{food}_{i+1}{ext}")
        os.rename(old_path, new_path)

def main():
    classes = ['biryani', 'dosa', 'idli', 'samosa', 'chapati']
    
    # Calculate path relative to project root
    PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    base_dir = os.path.join(PROJECT_ROOT, 'backend', 'data', 'indian_food')
    
    keywords_map = {
        'biryani': ['biryani indian food', 'chicken biryani plate'],
        'dosa': ['dosa indian food', 'masala dosa plate', 'south indian dosa'],
        'idli': ['idli indian food', 'idli sambar breakfast', 'steamed rice cake idli'],
        'samosa': ['samosa indian food', 'spicy vegetable samosa', 'indian snack samosa'],
        'chapati': ['chapati indian food', 'roti indian flatbread', 'whole wheat chapati phulka']
    }
    
    setup_directories(base_dir, classes)
    
    for food in classes:
        print(f"\n--- Expanding Dataset: {food.upper()} ---")
        for kw in keywords_map[food]:
            download_images(base_dir, food, limit=60, keyword=kw)
        clean_and_standardize(base_dir, food)
        
    print("\n" + "="*40)
    print("SUPPLEMENTAL DATASET COLLECTION COMPLETE")
    print("="*40)
    
    for food in classes:
        count = len(os.listdir(os.path.join(base_dir, food)))
        print(f"- {food.capitalize()}: {count} images")
    print("="*40)

if __name__ == "__main__":
    main()
