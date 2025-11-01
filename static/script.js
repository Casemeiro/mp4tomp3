
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('converterForm');
    const fileInput = document.getElementById('fileInput');
    const fileInfo = document.getElementById('fileInfo');
    const convertBtn = document.getElementById('convertBtn');
    const status = document.getElementById('status');
    const progressBar = document.getElementById('progressBar');
    const progressArea = document.querySelector('.progress-area');
    const dropZone = document.getElementById('dropZone');

    // Handle drag and drop
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.add('drag-over'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.remove('drag-over'), false);
    });

    dropZone.addEventListener('drop', (e) => {
        fileInput.files = e.dataTransfer.files;
        handleFile(fileInput.files[0]);
    }, false);

    // Handle file selection
    fileInput.addEventListener('change', (e) => {
        handleFile(e.target.files[0]);
    });

    function handleFile(file) {
        if (!file) {
            fileInfo.textContent = 'No file selected';
            convertBtn.disabled = true;
            return;
        }
        
        if (!file.type.includes('video/mp4')) {
            alert('Please select a valid MP4 file');
            fileInput.value = ''; // Clear the selection
            fileInfo.textContent = 'No file selected';
            convertBtn.disabled = true;
            return;
        }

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
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const file = fileInput.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);

        try {
            // Update UI
            convertBtn.disabled = true;
            progressArea.hidden = false;
            progressBar.style.width = '50%'; // Simulate progress
            status.textContent = 'Uploading and converting...';

            const response = await fetch('/convert', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();

            if (response.ok) {
                status.textContent = 'Conversion complete! Preparing download...';
                progressBar.style.width = '100%';
                window.location.href = result.download_url;
            } else {
                throw new Error(result.error || 'Conversion failed');
            }

        } catch (error) {
            console.error('Conversion error:', error);
            status.textContent = `Error: ${error.message}`;
            alert(`An error occurred: ${error.message}`);
        } finally {
            // Reset UI after a delay
            setTimeout(() => {
                convertBtn.disabled = false;
                progressArea.hidden = true;
                progressBar.style.width = '0%';
                status.textContent = '';
                fileInput.value = '';
                handleFile(null);
            }, 5000);
        }
    });
});
