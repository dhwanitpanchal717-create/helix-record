const Router = {
    routes: {},
    currentRoute: '',

    add(route, viewRenderer) {
        this.routes[route] = viewRenderer;
    },

    async navigate(route, params = null) {
        this.currentRoute = route;
        const main = document.getElementById("app-content");
        main.innerHTML = `<div style="height:200px; background:var(--border); border-radius:var(--radius-lg); animation:pulse 1.5s infinite;"></div>`;
        
        document.querySelectorAll(".nav-item").forEach(item => {
            item.classList.toggle("active", item.getAttribute("data-route") === route);
        });

        try {
            if (this.routes[route]) {
                await this.routes[route](main, params);
            }
        } catch(e) {
            main.innerHTML = `<div class="card"><h3 style="color:var(--pending)">Runtime error loading page view</h3><p>${e.message}</p></div>`;
        }
        lucide.createIcons();
    }
};