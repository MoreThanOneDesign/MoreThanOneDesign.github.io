/* ==========================================
   MORETHANONE PLATFORM
   FILE SERVICE
========================================== */

export const FileService = {
    allowedTypes: [
        "application/pdf",
        "application/zip",
        "application/x-zip-compressed",
        "application/octet-stream"
    ],

    createFiles(fileList) {
        if (!fileList || fileList.length === 0) {
            return [];
        }

        return Array.from(fileList).map((file) => ({
            id: crypto.randomUUID(),

            name: file.name,
            type: file.type || "Unknown",
            extension: this.getExtension(file.name),

            size: file.size,
            sizeLabel: this.formatFileSize(file.size),

            version: "1.0.0",

            customerDownload: true,

            maxDownloads: "",
            unlimitedDownloads: true,

            file
        }));
    },

    removeFile(files, fileId) {
        return files.filter(
            (file) => file.id !== fileId
        );
    },

    updateFile(files, fileId, changes) {
        return files.map((file) => {
            if (file.id !== fileId) {
                return file;
            }

            return {
                ...file,
                ...changes
            };
        });
    },

    getExtension(fileName = "") {
        const parts = fileName.split(".");

        if (parts.length < 2) {
            return "FILE";
        }

        return parts.pop().toUpperCase();
    },

    formatFileSize(bytes) {
        if (bytes < 1024) {
            return `${bytes} B`;
        }

        if (bytes < 1024 * 1024) {
            return `${(bytes / 1024).toFixed(1)} KB`;
        }

        return `${(
            bytes /
            (1024 * 1024)
        ).toFixed(1)} MB`;
    }
};