/* storage.js - Full-Stack Projects Sync and Token Manager */

const STORAGE_KEYS = {
  TOKEN: 'mindmap_auth_token',
  USER: 'mindmap_auth_user',
  CURRENT_PROJECT: 'mindmap_ai_current_id'
};

export const StorageManager = {
  // --- Auth Session Store ---
  getToken() {
    return localStorage.getItem(STORAGE_KEYS.TOKEN) || '';
  },

  setToken(token) {
    if (token) {
      localStorage.setItem(STORAGE_KEYS.TOKEN, token);
    } else {
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
    }
  },

  getUser() {
    try {
      const u = localStorage.getItem(STORAGE_KEYS.USER);
      return u ? JSON.parse(u) : null;
    } catch (e) {
      return null;
    }
  },

  setUser(user) {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.USER);
    }
  },

  clearSession() {
    this.setToken(null);
    this.setUser(null);
    this.setCurrentProjectId(null);
  },

  isLoggedIn() {
    return !!this.getToken();
  },

  // --- Backend Projects CRUD ---
  async getAllProjects(token) {
    if (!token) return {};
    
    try {
      const response = await fetch('/api/projects', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error(`Server returned error: ${response.status}`);
      }
      
      const list = await response.json();
      // Convert array back into key-value map for app compatibility
      const projectsMap = {};
      list.forEach(proj => {
        projectsMap[proj.id] = proj;
      });
      return projectsMap;
    } catch (err) {
      console.error('Failed to sync projects from server:', err);
      throw err;
    }
  },

  async saveProject(token, project) {
    if (!token) return;
    
    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(project)
      });
      
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to save project to server.');
      }
      
      return await response.json();
    } catch (err) {
      console.error('Error saving project to server:', err);
      throw err;
    }
  },

  async deleteProject(token, id) {
    if (!token) return;
    
    try {
      const response = await fetch(`/api/projects/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to delete project on server.');
      }
      
      if (this.getCurrentProjectId() === id) {
        this.setCurrentProjectId(null);
      }
      
      return await response.json();
    } catch (err) {
      console.error('Error deleting project from server:', err);
      throw err;
    }
  },

  // --- Local Project Tab States ---
  getCurrentProjectId() {
    return localStorage.getItem(STORAGE_KEYS.CURRENT_PROJECT) || null;
  },

  setCurrentProjectId(id) {
    if (id) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_PROJECT, id);
    } else {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_PROJECT);
    }
  },

  // --- Export / Import Utilities ---
  exportToJsonFile(project) {
    if (!project) return;
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(project, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${project.title.replace(/\s+/g, '_')}_mindmap.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  },

  importFromJsonFile(token, file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const project = JSON.parse(event.target.result);
          if (!project.id || !project.title || !project.rootNode) {
            throw new Error("Invalid mindmap file format");
          }
          await this.saveProject(token, project);
          resolve(project);
        } catch (e) {
          reject(e);
        }
      };
      reader.onerror = () => reject(new Error("File reading error"));
      reader.readAsText(file);
    });
  }
};
