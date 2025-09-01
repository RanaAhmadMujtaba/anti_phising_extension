from flask import Flask, request, jsonify
import joblib
import nltk
import numpy as np
import re
from nltk.corpus import stopwords
from flask_cors import CORS

from flask import Flask, request, jsonify
import csv
import os
from datetime import datetime



app = Flask(__name__)
CORS(app)
# Load models
try:
    email_model = joblib.load("email_model_v1.joblib")
    email_vectorizer = joblib.load("email_vectorizer_v1.joblib")
    url_model = joblib.load("url_model_v1.joblib")
    print("✅ Models loaded successfully.")
except Exception as e:
    print(f"❌ Error loading models: {e}")
    raise

# Preprocessing for emails
def clean_email_text(text):
    tokens = nltk.word_tokenize(str(text).lower())
    stop_words = set(stopwords.words("english"))
    return " ".join([word for word in tokens if word.isalnum() and word not in stop_words])

# Feature extraction for URLs
def extract_url_features(url):
    return [
        len(url),
        len(re.findall(r'[^a-zA-Z0-9]', url)),
        int(url.startswith("https")),
        url.count('.'),
        url.count('-'),
        url.count('/'),
        url.count('?'),
        url.count('=')
    ]
# ---------------------------
# Email Scan Endpoint
# ---------------------------
@app.route('/scan-email-v1', methods=['POST'])
def scan_email_v1():
    data = request.get_json()
    email_content = data.get("email")

    if not email_content:
        return jsonify({"error": "No email content provided."}), 400

    cleaned = clean_email_text(email_content)
    vectorized = email_vectorizer.transform([cleaned])
    prediction = email_model.predict(vectorized)[0]

    result = "Phishing Email" if prediction == 1 else "Legitimate Email"
    return jsonify({
        "input": email_content,
        "prediction": int(prediction),
        "result": result
    })

# ---------------------------
# URL Scan Endpoint
# ---------------------------
@app.route('/scan-url-v1', methods=['POST'])
def scan_url_v1():
    data = request.get_json()
    url = data.get("url")

    if not url:
        return jsonify({"error": "No URL provided."}), 400

    features = np.array([extract_url_features(url)])
    prediction = url_model.predict(features)[0]

    result = "Phishing URL" if prediction == 1 else "Legitimate URL"

    return jsonify({
        "input": url,
        "prediction": int(prediction),
        "result": result
    })



# Feedback storage file
FEEDBACK_CSV = "feedback_logs.csv"

# Ensure feedback file exists with headers
if not os.path.exists(FEEDBACK_CSV):
    with open(FEEDBACK_CSV, "w", newline='', encoding='utf-8') as f:
        writer = csv.writer(f)
        writer.writerow(["timestamp", "type", "content", "prediction", "feedback"])

@app.route('/feedback', methods=['POST'])
def save_feedback():
    data = request.get_json()
    required_fields = ["type", "content", "prediction", "feedback"]
    
    if not all(k in data for k in required_fields):
        return jsonify({"error": "Missing required fields"}), 400

    timestamp = datetime.utcnow().isoformat()
    row = [timestamp, data["type"], data["content"], data["prediction"], data["feedback"]]

    try:
        with open(FEEDBACK_CSV, "a", newline='', encoding='utf-8') as f:
            writer = csv.writer(f)
            writer.writerow(row)
        return jsonify({"message": "Feedback recorded successfully."}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500



# ---------------------------
# Health Check
# ---------------------------
@app.route('/')
def index():
    return "✅ Phishing Detection API (v1) is up and running."

# ---------------------------
# Start Server
# ---------------------------
if __name__ == '__main__':
    app.run(debug=True)
