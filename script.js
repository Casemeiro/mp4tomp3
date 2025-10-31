// Initialize ffmpeg
const { createFFmpeg, fetchFile } = FFmpeg;
const ffmpeg = createFFmpeg({
    log: true,
    progress: ({ ratio }) => {
        // Update progress bar
        if (ratio < 1) {
            progressBar.style.width = `${ratio * 100}%`;
            status.textContent = `Converting: ${(ratio * 100).toFixed(0)}%`;
        }
    }
});

// Get DOM elements
const form = document.getElementById('converterForm');
const fileInput = document.getElementById('fileInput');
const fileInfo = document.getElementById('fileInfo');
const convertBtn = document.getElementById('convertBtn');
const status = document.getElementById('status');
const progressBar = document.getElementById('progressBar');
const progressArea = document.querySelector('.progress-area');
const dropZone = document.getElementById('dropZone');

// Load ffmpeg
let ffmpegLoaded = false;

const loadFFmpeg = async () => {
    if (!ffmpegLoaded) {
        status.textContent = 'Loading converter...';
        try {
            await ffmpeg.load();
            console.log('ffmpeg is ready!');
            ffmpegLoaded = true;
            status.textContent = 'Converter ready!';
            if (fileInput.files.length > 0) {
                convertBtn.disabled = false;
            }
        } catch (err) {
            console.error('Failed to load ffmpeg:', err);
            status.textContent = 'Failed to load converter: ' + err.message;
            convertBtn.disabled = true;
        }
    }
};

// Load ffmpeg when the page loads
loadFFmpeg();

// Handle drag and drop
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, preventDefaults, false);
});

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, highlight, false);
});

['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, unhighlight, false);
});

function highlight() {
    dropZone.classList.add('drag-over');
}

function unhighlight() {
    dropZone.classList.remove('drag-over');
}

dropZone.addEventListener('drop', handleDrop, false);

function handleDrop(e) {
    const dt = e.dataTransfer;
    const file = dt.files[0];
    handleFile(file);
}

// Handle file selection
fileInput.addEventListener('change', (e) => {
    handleFile(e.target.files[0]);
});

function handleFile(file) {
    if (!file) return;
    
    // Validate file type
    if (!file.type.includes('video/mp4')) {
        alert('Please select a valid MP4 file');
        return;
    }

    // Check file size (64MB limit)
    if (file.size > 64 * 1024 * 1024) {
        alert('File size exceeds 64MB limit');
        return;
    }

    // Update UI with file info
    fileInfo.textContent = `Selected: ${file.name} (${formatFileSize(file.size)})`;
    convertBtn.disabled = false;
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Handle conversion
convertBtn.addEventListener('click', async () => {
    const file = fileInput.files[0];
    if (!file) return;

    if (!ffmpegLoaded) {
        alert('Please wait for the converter to finish loading');
        return;
    }

    try {
        // Update UI
        convertBtn.disabled = true;
        progressArea.hidden = false;
        status.textContent = 'Starting conversion...';
        progressBar.style.width = '0%';

        // Write the file to memory
        status.textContent = 'Reading file...';
        const fileData = await fetchFile(file);
        await ffmpeg.FS('writeFile', file.name, fileData);

        // Run the FFmpeg command
        status.textContent = 'Converting...';
        await ffmpeg.run(
            '-i', file.name,           // Input file
            '-vn',                     // No video
            '-acodec', 'libmp3lame',   // MP3 codec
            '-ab', '320k',             // Bitrate
            '-ar', '44100',            // Sample rate
            'output.mp3'               // Output file
        );

        // Read the result
        status.textContent = 'Preparing download...';
        const data = await ffmpeg.FS('readFile', 'output.mp3');

        // Create download link
        const blob = new Blob([data.buffer], { type: 'audio/mp3' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const outputFileName = file.name.replace('.mp4', '.mp3');
        a.href = url;
        a.download = outputFileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        // Clean up
        await ffmpeg.FS('unlink', file.name);
        await ffmpeg.FS('unlink', 'output.mp3');

        // Update UI
        status.textContent = 'Conversion complete!';
        progressBar.style.width = '100%';

    } catch (error) {
        console.error('Conversion error:', error);
        status.textContent = `Error: ${error.message}`;
        alert('An error occurred during conversion. Please try again.');
    } finally {
        convertBtn.disabled = false;
    }
});