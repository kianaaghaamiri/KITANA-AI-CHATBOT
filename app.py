from flask import Flask, request, jsonify
from flask_cors import CORS
from jarvis_core import JarvisAI
import logging
import os
from dotenv import load_dotenv

# Load env
load_dotenv()

# ✅ ONE Flask INSTANCE ONLY
app = Flask(
    __name__,
    static_folder="../frontend",
    static_url_path=""
)

CORS(app)

# Initialize AI
jarvis = JarvisAI()

# Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# =========================
# FRONTEND ROUTE
# =========================
@app.route("/")
def home():
    return app.send_static_file("index.html")


# =========================
# CHAT API
# =========================
@app.route('/api/chat', methods=['GET', 'POST'])
def chat():
    if request.method == 'GET':
        return jsonify({
            'message': 'Use POST method',
            'status': 'method-not-allowed'
        }), 200

    try:
        data = request.json
        user_message = data.get('message', '').strip()

        if not user_message:
            return jsonify({'error': 'Empty message'}), 400

        response = jarvis.process_message(user_message)

        return jsonify({
            'message': response,
            'status': 'success'
        })

    except Exception as e:
        logger.error(f"Error: {str(e)}")
        return jsonify({
            'error': str(e),
            'status': 'error'
        }), 500


# =========================
# STATUS
# =========================
@app.route('/api/status', methods=['GET'])
def status():
    return jsonify({
        'status': 'online',
        'name': 'JARVIS',
        'version': '1.0.0'
    })


# =========================
# COMMANDS
# =========================
@app.route('/api/commands', methods=['GET'])
def get_commands():
    commands = jarvis.get_available_commands()
    return jsonify({'commands': commands})


# =========================
# RUN SERVER
# =========================
if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)