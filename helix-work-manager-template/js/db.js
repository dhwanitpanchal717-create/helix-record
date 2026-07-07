class HelixDatabase {
    constructor() {
        this.dbName = "HelixStore";
        this.version = 1;
        this.db = null;
    }

    async open() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.version);
            request.onupgradeneeded = (e) => {
                const db = e.target.result;
                
                if (!db.objectStoreNames.contains("companies")) {
                    const compStore = db.createObjectStore("companies", { keyPath: "id" });
                    compStore.createIndex("name", "name", { unique: true });
                }
                
                if (!db.objectStoreNames.contains("works")) {
                    const workStore = db.createObjectStore("works", { keyPath: "id" });
                    workStore.createIndex("serial", "serialNumber", { unique: true });
                    workStore.createIndex("companyId", "companyId", { unique: false });
                    workStore.createIndex("date", "date", { unique: false });
                }
                
                if (!db.objectStoreNames.contains("bills")) {
                    db.createObjectStore("bills", { keyPath: "workId" });
                }
            };
            request.onsuccess = (e) => { this.db = e.target.result; resolve(); };
            request.onerror = (e) => reject(e.target.error);
        });
    }

    async saveRecord(storeName, record) {
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(storeName, "readwrite");
            const store = tx.objectStore(storeName);
            const request = store.put(record);
            request.onsuccess = () => resolve();
            request.onerror = (e) => reject(e.target.error);
        });
    }

    async getAll(storeName) {
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(storeName, "readonly");
            const store = tx.objectStore(storeName);
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = (e) => reject(e.target.error);
        });
    }

    async getById(storeName, id) {
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(storeName, "readonly");
            const store = tx.objectStore(storeName);
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = (e) => reject(e.target.error);
        });
    }

    async deleteRecord(storeName, id) {
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(storeName, "readwrite");
            const store = tx.objectStore(storeName);
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = (e) => reject(e.target.error);
        });
    }
}

const hDB = new HelixDatabase();