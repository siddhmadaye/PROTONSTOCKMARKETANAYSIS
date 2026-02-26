from PIL import Image
import numpy as np

def remove_background(input_path, output_path):
    # Open the image
    img = Image.open(input_path).convert("RGBA")
    data = np.array(img)

    # Get the background color (top-left corner is usually a good bet)
    bg_color = data[0, 0, :3]
    
    # We want to remove colors close to this background color
    # Typical beige/off-white background
    # We'll allow some tolerance
    tolerance = 40 
    
    # Find all pixels that are "close" to the background color
    diff = np.abs(data[:, :, :3] - bg_color)
    mask = np.all(diff < tolerance, axis=2)
    
    # Set those pixels to transparent
    data[mask] = [0, 0, 0, 0]
    
    # Also, for the PROTON logo style, we want the text to be sharp.
    # Since the text is black, we can refine the mask:
    # Any pixel that is NOT very dark (high brightness) should be transparent
    # Let's try a different approach: keep only dark pixels
    
    # Calculate brightness (average of R, G, B)
    brightness = np.mean(data[:, :, :3], axis=2)
    
    # Threshold: anything brighter than 150 (out of 255) is likely background
    # (The text is very black, so it should be < 50)
    text_mask = brightness < 150
    
    # Make everything else transparent
    data[~text_mask] = [0, 0, 0, 0]
    
    # Create new image
    new_img = Image.fromarray(data)
    new_img.save(output_path, "PNG")

if __name__ == "__main__":
    remove_background(r"d:\Temp\stock_market_analysis\web_ui\assets\logo.png", r"d:\Temp\stock_market_analysis\web_ui\assets\logo_transparent.png")
