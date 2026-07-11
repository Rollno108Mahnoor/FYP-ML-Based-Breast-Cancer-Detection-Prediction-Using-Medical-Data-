from flask import Flask, render_template, request
import joblib
import numpy as np

app = Flask(__name__)

# Load Model, Scaler, and Features (Ensure you ran the training script first)
try:
    model = joblib.load('cancer_model.pkl')
    scaler = joblib.load('scaler.pkl')
    with open('features.txt', 'r') as f:
        features = f.read().split(',')
except:
    features = [] # Fallback if model not yet trained



@app.route('/predict', methods=['POST'])
def predict():
    # User se input lena
    input_data = [float(x) for x in request.form.values()]
    final_features = [np.array(input_data)]
    
    # Data scaling
    scaled_data = scaler.transform(final_features)
    
    # Prediction aur Probability
    prediction = model.predict(scaled_data)
    probability = model.predict_proba(scaled_data)[0] # [Benign_prob, Malignant_prob]
    
    risk_score = round(probability[1] * 100, 2) # Malignant hone ka kitna % risk hai
    result_text = "Malignant (High Risk)" if prediction[0] == 1 else "Benign (Low Risk)"

    return render_template('result.html', 
                           prediction_text=result_text, 
                           risk=risk_score, 
                           probs=list(probability))
