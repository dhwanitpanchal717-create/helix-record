const Utils = {
    async generateSerialNumber() {
        const works = await hDB.getAll("works");
        const prefix = "HLX-" + new Date().getFullYear() + "-";
        let maxInt = 1000;
        works.forEach(w => {
            if (w.serialNumber && w.serialNumber.startsWith(prefix)) {
                const numPart = parseInt(w.serialNumber.replace(prefix, ""), 10);
                if (!isNaN(numPart) && numPart > maxInt) maxInt = numPart;
            }
        });
        return prefix + (maxInt + 1);
    },

    formatCurrency(amount) {
        return "₹" + parseFloat(amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },

    toast(msg) {
        const bar = document.getElementById("snackbar");
        bar.textContent = msg;
        bar.classList.add("show");
        setTimeout(() => bar.classList.remove("show"), 3500);
    },

    fileToBlob(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve({ name: file.name, type: file.type, data: reader.result });
            reader.onerror = error => reject(error);
            reader.readAsDataURL(file);
        });
    }
};