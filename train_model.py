import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report
import joblib

def train_system():
    print("--- Starting Breast Cancer Model Training ---")
    
    # 1. Load the dataset
    try:
        df = pd.read_csv('data.csv')
        print("Dataset loaded successfully.")
    except FileNotFoundError:
        print("Error: 'data.csv' not found. Please ensure the file is in the same directory.")
        return

    # 2. Data Cleaning
    # Remove 'id' (not a feature) and 'Unnamed: 32' (empty column often found in this dataset)
    cols_to_drop = ['id', 'Unnamed: 32']
    df = df.drop(columns=[col for col in cols_to_drop if col in df.columns])
    
    # Encode target: Malignant (M) -> 1, Benign (B) -> 0
    df['diagnosis'] = df['diagnosis'].map({'M': 1, 'B': 0})
    
    # Define Features (X) and Target (y)
    X = df.drop('diagnosis', axis=1)
    y = df['diagnosis']
    
    # Save feature names to a text file for the Web App to use
    feature_names = list(X.columns)
    with open('features.txt', 'w') as f:
        f.write(','.join(feature_names))
    print(f"Saved {len(feature_names)} feature names to 'features.txt'.")

    # 3. Split the Data (80% Train, 20% Test)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    # 4. Feature Scaling (Essential for medical data consistency)
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    # Save the scaler for the Web App
    joblib.dump(scaler, 'scaler.pkl')
    print("Scaler saved as 'scaler.pkl'.")

    # 5. Model Training (Random Forest)
    model = RandomForestClassifier(n_estimators=100, random_state=42)
    model.fit(X_train_scaled, y_train)

    # 6. Evaluation
    predictions = model.predict(X_test_scaled)
    accuracy = accuracy_score(y_test, predictions)
    print(f"\nModel Training Complete!")
    print(f"Accuracy Score: {round(accuracy * 100, 2)}%")
    print("\nClassification Report:")
    print(classification_report(y_test, predictions))

    # 7. Save the trained model
    joblib.dump(model, 'cancer_model.pkl')
    print("Model saved as 'cancer_model.pkl'.")
    print("--- You are now ready to run 'python app.py' ---")

if __name__ == "__main__":
    train_system()