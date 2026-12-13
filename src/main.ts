import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import './index.css';
import './workspace.css';
import './editorial.css';
import { useAuthStore } from './stores/auth';
import { installVoiceDictation } from './voiceDictation';

const app = createApp(App);
const pinia = createPinia();

app.use(pinia);
installVoiceDictation();

// Initialize authentication state before mounting the app
const authStore = useAuthStore();
authStore.initialize().then(() => {
    app.use(router);
    app.mount('#app');
});
