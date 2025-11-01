
import os
import subprocess
from flask import Flask, request, render_template, send_from_directory, jsonify
from werkzeug.utils import secure_filename

app = Flask(__name__, template_folder='templates')
UPLOAD_FOLDER = 'uploads'
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Ensure the upload folder exists
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/convert', methods=['POST'])
def convert():
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400

    if file and file.filename.endswith('.mp4'):
        # Save the uploaded MP4 file
        mp4_filename = secure_filename(file.filename)
        mp4_path = os.path.join(app.config['UPLOAD_FOLDER'], mp4_filename)
        file.save(mp4_path)

        # Define the output MP3 file path
        mp3_filename = mp4_filename.rsplit('.', 1)[0] + '.mp3'
        mp3_path = os.path.join(app.config['UPLOAD_FOLDER'], mp3_filename)

        try:
            # Run the ffmpeg command
            subprocess.run([
                'ffmpeg',
                '-i', mp4_path,
                '-vn',
                '-q:a', '0',
                mp3_path
            ], check=True)
            
            # Return the path to the converted file
            return jsonify({"download_url": f"/download/{mp3_filename}"})

        except subprocess.CalledProcessError as e:
            return jsonify({"error": f"FFmpeg conversion failed: {e}"}), 500
        except Exception as e:
            return jsonify({"error": f"An error occurred: {e}"}), 500
    
    return jsonify({"error": "Invalid file type, please upload an MP4 file"}), 400

@app.route('/download/<filename>')
def download(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename, as_attachment=True)

if __name__ == '__main__':
    app.run(debug=True, port=8000)
