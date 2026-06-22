/* app.js - Full-Stack MindMap AI Controller */

import { StorageManager } from './storage.js';
import { GeminiClient } from './gemini.js';
import { MindMapCanvas } from './canvas.js';

// --- Static Guest Demo Data & Texts ---
const GUEST_DEMO_PROJECT = {
  id: 'guest_demo',
  title: 'Quantum Computing (Demo)',
  rootNode: 'demo_root',
  nodes: {
    'demo_root': {
      id: 'demo_root',
      title: 'Quantum Computing',
      description: 'Computing paradigm exploiting quantum mechanics.',
      parentId: null,
      children: ['demo_child1', 'demo_child2', 'demo_child3'],
      expanded: true
    },
    'demo_child1': {
      id: 'demo_child1',
      title: 'Superposition',
      description: 'Existing in multiple states simultaneously.',
      parentId: 'demo_root',
      children: ['demo_gchild1', 'demo_gchild2'],
      expanded: true
    },
    'demo_child2': {
      id: 'demo_child2',
      title: 'Entanglement',
      description: 'Spooky correlation between distant particles.',
      parentId: 'demo_root',
      children: ['demo_gchild3', 'demo_gchild4'],
      expanded: true
    },
    'demo_child3': {
      id: 'demo_child3',
      title: 'Applications',
      description: 'Real-world problem domains.',
      parentId: 'demo_root',
      children: ['demo_gchild5', 'demo_gchild6'],
      expanded: true
    },
    'demo_gchild1': {
      id: 'demo_gchild1',
      title: 'Qubits',
      description: 'The basic unit of quantum information.',
      parentId: 'demo_child1',
      children: [],
      expanded: true
    },
    'demo_gchild2': {
      id: 'demo_gchild2',
      title: 'Bloch Sphere',
      description: 'Geometric representation of qubit state space.',
      parentId: 'demo_child1',
      children: [],
      expanded: true
    },
    'demo_gchild3': {
      id: 'demo_gchild3',
      title: 'Spooky Action',
      description: 'Einstein\'s name for instantaneous correlation.',
      parentId: 'demo_child2',
      children: [],
      expanded: true
    },
    'demo_gchild4': {
      id: 'demo_gchild4',
      title: 'Quantum Teleportation',
      description: 'Protocol to transfer quantum states across space.',
      parentId: 'demo_child2',
      children: [],
      expanded: true
    },
    'demo_gchild5': {
      id: 'demo_gchild5',
      title: 'Cryptography',
      description: 'Unbreakable keys like QKD.',
      parentId: 'demo_child3',
      children: [],
      expanded: true
    },
    'demo_gchild6': {
      id: 'demo_gchild6',
      title: 'Drug Discovery',
      description: 'Simulating complex chemical molecular reactions.',
      parentId: 'demo_child3',
      children: [],
      expanded: true
    }
  }
};

const MOCK_DEMO_TEXTS = {
  'Quantum Computing': `### 🌀 Quantum Computing Overview
Quantum computing is a rapidly emerging technology that harnesses the laws of quantum mechanics to solve problems too complex for classical computers. 

Unlike classical silicon-based systems that utilize binary bits (0 or 1), quantum systems leverage unique physics concepts—like superposition, entanglement, and interference—to compute massive combinations of states simultaneously.

#### Core Breakthroughs:
1. **Exponential Parallelism**: Lays out a search space of $2^N$ options with just $N$ qubits.
2. **True Simulation of Physics**: Enables the modeling of chemical reactions and materials directly.
`,
  'Superposition': `### ⚛️ Quantum Superposition
Superposition is the ability of a quantum system to be in multiple states at the same time until it is measured. 

In classical computers, a bit is like a light switch: it is either **ON** (1) or **OFF** (0). In quantum computing, a qubit is like a spinning coin: while it is spinning, it exists in a blend of both heads and tails simultaneously.

#### The Math:
A qubit state $|\\psi\\rangle$ is written as a linear combination:
$$|\\psi\\rangle = \\alpha|0\\rangle + \\beta|1\\rangle$$
where $\\alpha$ and $\\beta$ are probability amplitudes.
`,
  'Qubits': `### 🔬 Qubits (Quantum Bits)
A qubit is the basic unit of quantum information, analogous to the classical bit. 

#### Physical Forms:
* **Superconducting Qubits**: Microscopic loops of superconducting wire (used by Google, IBM).
* **Trapped Ions**: Individual atoms held in place in vacuum chambers by electric fields.
* **Photonic Qubits**: Individual particles of light (photons) manipulated via polarization.
`,
  'Bloch Sphere': `### 🌐 The Bloch Sphere
The Bloch Sphere is a geometrical representation of the pure state space of a two-level quantum mechanical system (a qubit).

* **North Pole**: Represents the state $|0\\rangle$.
* **South Pole**: Represents the state $|1\\rangle$.
* **Equator**: Represents equal superpositions of both states (e.g. $|+\\rangle$ or $|-\\rangle$).
`,
  'Entanglement': `### 🔗 Quantum Entanglement
Quantum Entanglement is a state where two or more particles become connected such that the physical properties of one instantly determine the properties of the other, regardless of distance.

#### Why it matters:
* **Quantum Communication**: Serves as the basis for quantum teleportation protocols.
* **Superdense Coding**: Allows sending two classical bits of information using only one entangled qubit.
`,
  'Spooky Action': `### 👻 Spooky Action at a Distance
"Spooky action at a distance" was the skeptical phrase Albert Einstein used to describe quantum entanglement. He disliked the idea because it appeared to allow information to travel faster than the speed of light, seemingly violating his Theory of Relativity.

Modern experiments have proven Einstein wrong—entanglement is real. However, it cannot be used to transmit classical messages faster than light, so relativity remains safe.
`,
  'Quantum Teleportation': `### 🚀 Quantum Teleportation
Quantum Teleportation is a process by which quantum information (e.g., the exact state of an atom or photon) can be transmitted from one location to another, with the help of classical communication and previously shared quantum entanglement.

*Note: It does not transport physical matter, only the quantum state itself.*
`,
  'Applications': `### 💼 Real-World Quantum Applications
Quantum computers are not general-purpose replacements for laptops. Instead, they excel at specific, highly complex mathematical calculations.

#### Primary Industries:
* **Finance**: Portfolio optimization and complex risk analysis models.
* **Logistics**: Finding the absolute shortest route for global supply chains.
* **AI & Machine Learning**: Speeding up pattern searches in massive datasets.
`,
  'Cryptography': `### 🔑 Quantum Cryptography
Quantum Cryptography leverages the laws of physics to secure data transmission.

#### Quantum Key Distribution (QKD):
QKD allows two parties to produce a shared random secret key. Because measuring a quantum state collapses its superposition, any attempt by an eavesdropper to intercept the key leaves measurable traces, making the communication 100% tamper-evident.
`,
  'Drug Discovery': `### 🧪 Quantum Drug Discovery
Simulating the chemical properties of even simple molecules is extremely difficult for classical computers because every electron interaction adds exponential complexity.

Quantum computers can model molecular structures and chemical reactions directly at the quantum level. This will drastically accelerate drug discovery timelines, allowing researchers to simulate new chemical compounds in seconds rather than years.
`
};

// --- State Variables ---
let currentProject = null;
let canvasInstance = null;
let toastTimeout = null;

// --- DOM References ---
const svgCanvas = document.getElementById('canvas-svg');
const authModal = document.getElementById('auth-modal');
const newProjectModal = document.getElementById('new-project-modal');

// Landing Page DOM
const landingPage = document.getElementById('landing-page');
const btnLandingLaunch = document.getElementById('btn-landing-launch');
const btnLandingDemo = document.getElementById('btn-landing-demo');
const demoBanner = document.getElementById('demo-banner');
const btnDemoSignin = document.getElementById('btn-demo-signin');
const btnDemoBackHome = document.getElementById('btn-demo-back-home');

// Auth DOM
const authCardLogin = document.getElementById('auth-card-login');
const authCardRegister = document.getElementById('auth-card-register');
const inputLoginUser = document.getElementById('login-username');
const inputLoginPass = document.getElementById('login-password');
const inputRegUser = document.getElementById('register-username');
const inputRegPass = document.getElementById('register-password');
const usernameDisplay = document.getElementById('username-display');

// Side Panels
const editorPanel = document.getElementById('editor-panel');
const projectsPanel = document.getElementById('projects-panel');
const projectList = document.getElementById('project-list');

// Toolbar buttons
const btnAddNode = document.getElementById('btn-add-node');
const btnDeleteNode = document.getElementById('btn-delete-node');
const btnRecenter = document.getElementById('btn-recenter');
const btnZoomIn = document.getElementById('btn-zoom-in');
const btnZoomOut = document.getElementById('btn-zoom-out');
const btnExportSvg = document.getElementById('btn-export-svg');

// Add Node controls
const inputNewChildTitle = document.getElementById('input-new-child-title');
const btnAddChildSubmit = document.getElementById('btn-add-child-submit');

// Gemini panel controls
const btnGeminiExpand = document.getElementById('btn-gemini-expand');
const btnGeminiWrite = document.getElementById('btn-gemini-write');
const textareaCustomPrompt = document.getElementById('textarea-custom-prompt');
const aiOutput = document.getElementById('ai-output');
const aiStatus = document.getElementById('ai-status');
const btnCopyOutput = document.getElementById('btn-copy-output');

// --- Helper: Toast Notification ---
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-area');
  
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let iconName = 'info';
  if (type === 'success') iconName = 'check-circle';
  if (type === 'error') iconName = 'alert-triangle';
  
  toast.innerHTML = `<i data-lucide="${iconName}"></i> <span>${message}</span>`;
  container.appendChild(toast);
  lucide.createIcons();
  
  // Slide out and remove
  setTimeout(() => {
    toast.style.animation = 'slide-in-toast 0.3s cubic-bezier(0.16, 1, 0.3, 1) reverse forwards';
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 4000);
}

// --- Auth Operations ---

function showLoginCard() {
  authCardRegister.style.display = 'none';
  authCardLogin.style.display = 'flex';
}

function showRegisterCard() {
  authCardLogin.style.display = 'none';
  authCardRegister.style.display = 'flex';
}

async function handleLogin() {
  const username = inputLoginUser.value.trim();
  const password = inputLoginPass.value;

  if (!username || !password) {
    showToast('Username and password are required.', 'error');
    return;
  }

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed.');

    StorageManager.setToken(data.token);
    StorageManager.setUser(data.user);
    
    showToast('Signed in successfully!', 'success');
    setupUserSessionUI(data.user.username);
    authModal.classList.remove('active');
    landingPage.classList.add('fade-out');
    demoBanner.style.display = 'none';
    
    // Load projects from database
    await syncUserProjects();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleRegister() {
  const username = inputRegUser.value.trim();
  const password = inputRegPass.value;

  if (!username || !password || username.length < 3 || password.length < 5) {
    showToast('Username (>=3 chars) and Password (>=5 chars) required.', 'error');
    return;
  }

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed.');

    StorageManager.setToken(data.token);
    StorageManager.setUser(data.user);
    
    showToast('Account registered and logged in!', 'success');
    setupUserSessionUI(data.user.username);
    authModal.classList.remove('active');
    landingPage.classList.add('fade-out');
    demoBanner.style.display = 'none';
    
    await syncUserProjects();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function handleLogout() {
  StorageManager.clearSession();
  showToast('Logged out successfully.', 'info');
  
  // Wipe canvas view and elements
  currentProject = null;
  canvasInstance.setData({}, null);
  document.querySelector('.app-logo span')?.remove();
  closeAllPanels();
  
  // Update header UI
  const authElements = document.querySelectorAll('.user-auth-element');
  authElements.forEach(el => el.style.display = 'none');
  
  // Show landing page welcome screen, hide guest banners
  demoBanner.style.display = 'none';
  landingPage.classList.remove('fade-out');
  
  // Reset input fields
  inputLoginUser.value = '';
  inputLoginPass.value = '';
  inputRegUser.value = '';
  inputRegPass.value = '';
  showLoginCard();
}

function setupUserSessionUI(username) {
  usernameDisplay.innerText = username;
  const authElements = document.querySelectorAll('.user-auth-element');
  authElements.forEach(el => {
    if (el.id === 'user-badge') {
      el.style.display = 'flex';
    } else {
      el.style.display = 'block';
    }
  });
}

// --- Live Guest Demo Flow ---

function enterGuestDemoMode() {
  landingPage.classList.add('fade-out');
  demoBanner.style.display = 'flex';
  
  currentProject = GUEST_DEMO_PROJECT;
  
  // Sync logo subtext
  const logo = document.querySelector('.app-logo');
  logo.querySelector('span')?.remove();
  const span = document.createElement('span');
  span.innerText = `/ Guest Demo`;
  logo.appendChild(span);
  
  canvasInstance.setData(GUEST_DEMO_PROJECT.nodes, GUEST_DEMO_PROJECT.rootNode);
  canvasInstance.resetView();
  
  showToast('Welcome to guest demo mode! Explore the canvas nodes.', 'info');
}

// --- Project Management Functions ---

async function createNewProject(seedTopic) {
  const token = StorageManager.getToken();
  if (!token) return;

  const projectId = 'map_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
  const rootNodeId = 'root_' + Date.now();
  
  const newMap = {
    id: projectId,
    title: seedTopic,
    rootNode: rootNodeId,
    nodes: {
      [rootNodeId]: {
        id: rootNodeId,
        title: seedTopic,
        description: 'Central Seed Concept',
        parentId: null,
        children: [],
        expanded: true
      }
    }
  };

  try {
    await StorageManager.saveProject(token, newMap);
    StorageManager.setCurrentProjectId(projectId);
    loadProject(newMap);
    showToast(`Canvas created: "${seedTopic}"`, 'success');
  } catch (err) {
    showToast(`Failed to create brainstorm: ${err.message}`, 'error');
  }
}

function loadProject(project) {
  currentProject = project;
  StorageManager.setCurrentProjectId(project.id);
  
  // Sync title
  const titleSpan = document.querySelector('.app-logo span');
  if (titleSpan) titleSpan.remove();
  const logo = document.querySelector('.app-logo');
  const span = document.createElement('span');
  span.innerText = `/ ${project.title}`;
  logo.appendChild(span);

  // Sync canvas
  canvasInstance.setData(project.nodes, project.rootNode);
  canvasInstance.resetView();
  
  // Reset panel UI
  closeAllPanels();
  updateProjectList();
}

async function deleteProject(id, title) {
  const token = StorageManager.getToken();
  if (!token) return;

  if (confirm(`Are you sure you want to delete the brainstorm "${title}"?`)) {
    try {
      await StorageManager.deleteProject(token, id);
      showToast(`Deleted "${title}"`, 'success');
      
      const currentId = StorageManager.getCurrentProjectId();
      if (!currentId || currentId === id) {
        // Find another project
        const projects = await StorageManager.getAllProjects(token);
        const keys = Object.keys(projects);
        if (keys.length > 0) {
          loadProject(projects[keys[0]]);
        } else {
          currentProject = null;
          canvasInstance.setData({}, null);
          document.querySelector('.app-logo span')?.remove();
          newProjectModal.classList.add('active');
        }
      } else {
        await updateProjectList();
      }
    } catch (err) {
      showToast(`Delete failed: ${err.message}`, 'error');
    }
  }
}

async function updateProjectList() {
  projectList.innerHTML = '';
  const token = StorageManager.getToken();
  if (!token) return;

  try {
    const projects = await StorageManager.getAllProjects(token);
    const currentId = StorageManager.getCurrentProjectId();
    
    const keys = Object.keys(projects).sort((a, b) => {
      return new Date(projects[b].updatedAt) - new Date(projects[a].updatedAt);
    });
    
    if (keys.length === 0) {
      projectList.innerHTML = `<div style="text-align: center; color: var(--text-muted); font-size: 13px; padding: 20px;">No saved brainstorms.</div>`;
      return;
    }
    
    keys.forEach(id => {
      const proj = projects[id];
      const item = document.createElement('div');
      item.style.cssText = `
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 10px 14px;
        background: ${id === currentId ? 'rgba(0, 240, 255, 0.08)' : 'rgba(255, 255, 255, 0.02)'};
        border: 1px solid ${id === currentId ? 'var(--accent-cyan)' : 'var(--border-color)'};
        border-radius: 8px;
        cursor: pointer;
        transition: all 0.2s ease;
      `;
      
      item.addEventListener('mouseenter', () => {
        item.style.borderColor = 'var(--accent-cyan)';
      });
      item.addEventListener('mouseleave', () => {
        item.style.borderColor = id === currentId ? 'var(--accent-cyan)' : 'var(--border-color)';
      });
      
      const info = document.createElement('div');
      info.style.cssText = 'flex: 1; min-width: 0;';
      info.addEventListener('click', () => {
        loadProject(proj);
      });
      
      const title = document.createElement('div');
      title.innerText = proj.title;
      title.style.cssText = 'font-weight: 600; font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--text-primary);';
      
      const time = document.createElement('div');
      const d = new Date(proj.updatedAt);
      time.innerText = `Modified: ${d.toLocaleDateString()} ${d.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;
      time.style.cssText = 'font-size: 11px; color: var(--text-muted); margin-top: 2px;';
      
      info.appendChild(title);
      info.appendChild(time);
      
      const delBtn = document.createElement('button');
      delBtn.className = 'toolbar-btn';
      delBtn.style.width = '30px';
      delBtn.style.height = '30px';
      delBtn.innerHTML = '<i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteProject(proj.id, proj.title);
      });
      
      item.appendChild(info);
      item.appendChild(delBtn);
      projectList.appendChild(item);
    });
    
    lucide.createIcons();
  } catch (err) {
    projectList.innerHTML = `<div style="text-align: center; color: #ef4444; font-size: 12px; padding: 20px;">Sync failed.</div>`;
  }
}

async function syncUserProjects() {
  const token = StorageManager.getToken();
  if (!token) return;

  try {
    const projects = await StorageManager.getAllProjects(token);
    const currentId = StorageManager.getCurrentProjectId();
    
    if (currentId && projects[currentId]) {
      loadProject(projects[currentId]);
    } else {
      const keys = Object.keys(projects);
      if (keys.length > 0) {
        loadProject(projects[keys[0]]);
      } else {
        // Open Create Brainstorm Modal
        newProjectModal.classList.add('active');
      }
    }
    await updateProjectList();
  } catch (err) {
    showToast(`Error syncing projects: ${err.message}`, 'error');
  }
}

// --- Side Panel Animation Control ---

function closeAllPanels() {
  editorPanel.classList.add('collapsed');
  projectsPanel.classList.add('collapsed');
  projectsPanel.style.transform = 'translateX(-100%)';
}

function toggleProjectsDrawer() {
  const isCollapsed = projectsPanel.classList.contains('collapsed');
  closeAllPanels();
  
  if (isCollapsed) {
    projectsPanel.classList.remove('collapsed');
    projectsPanel.style.transform = 'translateX(0)';
    updateProjectList();
  }
}

function openEditorPanel(nodeId) {
  const node = currentProject.nodes[nodeId];
  if (!node) return;
  
  // Show sidebar
  editorPanel.classList.remove('collapsed');
  
  // Sync details
  document.getElementById('panel-node-title').innerText = node.title;
  document.getElementById('panel-node-desc').innerText = node.description || 'No description.';
  
  // Compute path
  const path = [];
  let curr = node;
  while (curr) {
    path.unshift(curr.title);
    curr = curr.parentId ? currentProject.nodes[curr.parentId] : null;
  }
  document.getElementById('panel-node-path').innerText = path.join(' ➔ ');
  
  // Enable active tools for actual logged in users, disable node edit commands for guest demo
  if (currentProject.id === 'guest_demo') {
    btnAddNode.setAttribute('disabled', 'true');
    btnAddNode.classList.remove('active');
    btnDeleteNode.setAttribute('disabled', 'true');
  } else {
    btnAddNode.removeAttribute('disabled');
    btnAddNode.classList.add('active');
    btnDeleteNode.removeAttribute('disabled');
    if (node.id === currentProject.rootNode) {
      btnDeleteNode.setAttribute('disabled', 'true'); // can't delete root
    }
  }
  
  // Clear generator outputs
  aiOutput.innerText = 'AI text will be written here...';
  aiOutput.classList.add('empty');
  aiStatus.innerText = 'Ready';
  aiStatus.className = 'ai-output-badge';
  btnCopyOutput.setAttribute('disabled', 'true');
}

// --- Custom Nodes Operations ---

async function addNewSubtopic(parentId, title, desc = '') {
  if (currentProject.id === 'guest_demo') {
    showToast('Demo Mode: Please Sign In to modify mind maps.', 'info');
    authModal.classList.add('active');
    return;
  }

  if (!title.trim()) return;
  const token = StorageManager.getToken();
  if (!token) return;
  
  const parentNode = currentProject.nodes[parentId];
  if (!parentNode) return;
  
  const nodeId = 'node_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
  
  const newNode = {
    id: nodeId,
    title: title.trim(),
    description: desc.trim() || 'Custom Subtopic',
    parentId: parentId,
    children: [],
    expanded: true
  };
  
  currentProject.nodes[nodeId] = newNode;
  parentNode.children.push(nodeId);
  parentNode.expanded = true;
  
  try {
    await StorageManager.saveProject(token, currentProject);
    canvasInstance.render();
    canvasInstance.selectNode(nodeId);
    showToast(`Added subtopic "${title}"`, 'success');
  } catch (err) {
    showToast(`Save failed: ${err.message}`, 'error');
  }
}

async function deleteNode(nodeId) {
  if (currentProject.id === 'guest_demo') {
    showToast('Demo Mode: Please Sign In to modify mind maps.', 'info');
    authModal.classList.add('active');
    return;
  }

  if (!nodeId || nodeId === currentProject.rootNode) return;
  const token = StorageManager.getToken();
  if (!token) return;
  
  const node = currentProject.nodes[nodeId];
  if (!node) return;
  
  const parentId = node.parentId;
  const parentNode = currentProject.nodes[parentId];
  
  if (confirm(`Delete node "${node.title}" and all its subtopics?`)) {
    // Recursive cleaner
    const purgeNode = (nid) => {
      const n = currentProject.nodes[nid];
      if (!n) return;
      if (n.children && n.children.length > 0) {
        n.children.forEach(cid => purgeNode(cid));
      }
      delete currentProject.nodes[nid];
    };
    
    purgeNode(nodeId);
    
    // Remove reference from parent's children
    if (parentNode) {
      parentNode.children = parentNode.children.filter(cid => cid !== nodeId);
    }
    
    try {
      await StorageManager.saveProject(token, currentProject);
      
      closeAllPanels();
      btnAddNode.setAttribute('disabled', 'true');
      btnAddNode.classList.remove('active');
      btnDeleteNode.setAttribute('disabled', 'true');
      
      canvasInstance.selectedNodeId = null;
      canvasInstance.render();
      
      showToast(`Deleted subtopic`, 'success');
    } catch (err) {
      showToast(`Failed to delete: ${err.message}`, 'error');
    }
  }
}

// --- Gemini API Call Actions ---

async function expandNodeWithAI() {
  const selectedNode = canvasInstance.getSelectedNode();
  if (!selectedNode) {
    showToast('Select a node to expand first.', 'error');
    return;
  }

  // Intercept if guest demo
  if (currentProject && currentProject.id === 'guest_demo') {
    showToast('Demo Mode: Please Sign In to brainstorm using live Gemini AI expansions!', 'info');
    authModal.classList.add('active');
    return;
  }
  
  const token = StorageManager.getToken();
  if (!token) {
    showToast('Please sign in first.', 'error');
    authModal.classList.add('active');
    return;
  }
  
  // Show loading indicator on canvas
  selectedNode.loading = true;
  canvasInstance.render();
  showToast(`Brainstorming subtopics for "${selectedNode.title}"...`, 'info');
  
  // Construct path
  const path = [];
  let curr = selectedNode;
  while (curr) {
    path.unshift(curr.title);
    curr = curr.parentId ? currentProject.nodes[curr.parentId] : null;
  }
  
  const existingSubtopicTitles = selectedNode.children.map(cid => currentProject.nodes[cid]?.title || '');
  
  try {
    const subtopics = await GeminiClient.expandNode(token, path, existingSubtopicTitles);
    
    selectedNode.loading = false;
    
    if (!subtopics || subtopics.length === 0) {
      showToast('Gemini did not return any new subtopics.', 'info');
      canvasInstance.render();
      return;
    }
    
    subtopics.forEach(sub => {
      const childId = 'node_' + Date.now() + '_' + Math.random().toString(36).substring(2, 5);
      const childNode = {
        id: childId,
        title: sub.title,
        description: sub.description,
        parentId: selectedNode.id,
        children: [],
        expanded: true
      };
      
      currentProject.nodes[childId] = childNode;
      selectedNode.children.push(childId);
    });
    
    selectedNode.expanded = true;
    await StorageManager.saveProject(token, currentProject);
    
    canvasInstance.render();
    canvasInstance.selectNode(selectedNode.id); // Refresh focus
    showToast(`Added ${subtopics.length} AI-generated subtopics!`, 'success');
  } catch (err) {
    selectedNode.loading = false;
    canvasInstance.render();
    showToast(`AI Expansion failed: ${err.message}`, 'error');
  }
}

async function writeDraftWithAI() {
  const selectedNode = canvasInstance.getSelectedNode();
  if (!selectedNode) {
    showToast('Select a node first.', 'error');
    return;
  }

  // Intercept if guest demo to simulate response
  if (currentProject && currentProject.id === 'guest_demo') {
    const text = MOCK_DEMO_TEXTS[selectedNode.title];
    if (text) {
      aiStatus.innerText = 'Generating...';
      aiStatus.className = 'ai-output-badge';
      aiOutput.innerText = 'Writing text... Please stand by...';
      aiOutput.classList.remove('empty');
      btnCopyOutput.setAttribute('disabled', 'true');
      
      setTimeout(() => {
        aiStatus.innerText = 'Finished';
        aiStatus.className = 'ai-output-badge';
        aiOutput.innerText = text;
        btnCopyOutput.removeAttribute('disabled');
        showToast('Mock draft generated successfully!', 'success');
      }, 1000);
    } else {
      showToast('No pre-saved demo text for this node. Select a primary subtopic!', 'info');
    }
    return;
  }
  
  const token = StorageManager.getToken();
  if (!token) {
    showToast('Please sign in first.', 'error');
    authModal.classList.add('active');
    return;
  }
  
  const instruction = textareaCustomPrompt.value.trim();
  if (!instruction) {
    showToast('Please select a preset writing mode or write some instructions.', 'error');
    return;
  }
  
  // Set UI state
  aiStatus.innerText = 'Generating...';
  aiStatus.className = 'ai-output-badge';
  aiOutput.innerText = 'Writing text... Please stand by...';
  aiOutput.classList.remove('empty');
  btnCopyOutput.setAttribute('disabled', 'true');
  
  // Construct path
  const path = [];
  let curr = selectedNode;
  while (curr) {
    path.unshift(curr.title);
    curr = curr.parentId ? currentProject.nodes[curr.parentId] : null;
  }
  
  try {
    const text = await GeminiClient.generateWritingAssist(token, path, instruction);
    
    aiStatus.innerText = 'Finished';
    aiStatus.className = 'ai-output-badge';
    aiOutput.innerText = text;
    btnCopyOutput.removeAttribute('disabled');
    showToast('Draft section successfully generated!', 'success');
  } catch (err) {
    aiStatus.innerText = 'Failed';
    aiStatus.className = 'ai-output-badge';
    aiOutput.innerText = `Error: ${err.message}`;
    showToast(`Content writing failed: ${err.message}`, 'error');
  }
}

// --- SVG Export ---

function exportSvgImage() {
  try {
    const svgCopy = svgCanvas.cloneNode(true);
    svgCopy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    
    // Inline styling so download preserves colors and typography
    const styleEl = document.createElement('style');
    styleEl.textContent = `
      .map-link { fill: none; stroke: #00f0ff; stroke-width: 2.5px; }
      .node-card {
        background: #121620;
        border: 1px solid rgba(255,255,255,0.15);
        border-radius: 12px;
        padding: 12px;
        font-family: sans-serif;
        color: #fff;
      }
      .node-title { font-weight: bold; font-size: 14px; color: #f3f4f6; margin-bottom: 4px; }
      .node-desc { font-size: 11px; color: #9ca3af; }
      .node-group.root .node-card { border: 2px solid #00f0ff; }
      .node-group.active .node-card { border: 2px solid #ab47bc; }
    `;
    svgCopy.insertBefore(styleEl, svgCopy.firstChild);
    
    const svgString = new XMLSerializer().serializeToString(svgCopy);
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);
    
    const downloadAnchor = document.createElement('a');
    downloadAnchor.href = svgUrl;
    downloadAnchor.download = `mindmap_${currentProject ? currentProject.title.replace(/\s+/g, '_') : 'export'}.svg`;
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    
    showToast('Successfully exported Mindmap as SVG!', 'success');
  } catch (err) {
    showToast(`SVG export failed: ${err.message}`, 'error');
  }
}

// --- Event Bindings ---

function setupEvents() {
  
  // Landing Welcome Page CTAs
  btnLandingLaunch.addEventListener('click', () => {
    showLoginCard();
    authModal.classList.add('active');
  });

  btnLandingDemo.addEventListener('click', enterGuestDemoMode);

  btnDemoSignin.addEventListener('click', () => {
    showLoginCard();
    authModal.classList.add('active');
  });

  btnDemoBackHome.addEventListener('click', () => {
    currentProject = null;
    demoBanner.style.display = 'none';
    canvasInstance.setData({}, null);
    document.querySelector('.app-logo span')?.remove();
    closeAllPanels();
    landingPage.classList.remove('fade-out');
  });

  // Auth navigation & actions
  document.getElementById('link-show-register').addEventListener('click', (e) => {
    e.preventDefault();
    showRegisterCard();
  });

  document.getElementById('link-show-login').addEventListener('click', (e) => {
    e.preventDefault();
    showLoginCard();
  });

  document.getElementById('btn-login-submit').addEventListener('click', handleLogin);
  inputLoginPass.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleLogin();
  });

  document.getElementById('btn-register-submit').addEventListener('click', handleRegister);
  inputRegPass.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleRegister();
  });

  document.getElementById('btn-logout').addEventListener('click', handleLogout);

  // Projects sidebar triggers
  document.getElementById('btn-toggle-projects').addEventListener('click', toggleProjectsDrawer);
  document.getElementById('btn-close-projects').addEventListener('click', () => {
    projectsPanel.classList.add('collapsed');
    projectsPanel.style.transform = 'translateX(-100%)';
  });

  // New brainstorm triggers
  document.getElementById('btn-new-project-drawer').addEventListener('click', () => {
    if (currentProject && currentProject.id === 'guest_demo') {
      showToast('Demo Mode: Please Sign In to create maps.', 'info');
      authModal.classList.add('active');
      return;
    }
    document.getElementById('input-project-topic').value = '';
    newProjectModal.classList.add('active');
  });
  
  document.getElementById('btn-new-project-cancel').addEventListener('click', () => {
    newProjectModal.classList.remove('active');
  });
  
  document.getElementById('btn-new-project-save').addEventListener('click', () => {
    const topic = document.getElementById('input-project-topic').value.trim();
    if (!topic) {
      showToast('Enter a valid seed topic.', 'error');
      return;
    }
    newProjectModal.classList.remove('active');
    createNewProject(topic);
  });

  // Import / Export JSON
  document.getElementById('btn-export-json').addEventListener('click', () => {
    if (!currentProject) {
      showToast('No active project to export.', 'error');
      return;
    }
    StorageManager.exportToJsonFile(currentProject);
    showToast('Exported project JSON!', 'success');
  });

  const fileImport = document.getElementById('file-import');
  document.getElementById('btn-import-json').addEventListener('click', () => {
    if (currentProject && currentProject.id === 'guest_demo') {
      showToast('Demo Mode: Please Sign In to import projects.', 'info');
      authModal.classList.add('active');
      return;
    }
    fileImport.click();
  });

  fileImport.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const token = StorageManager.getToken();
    if (!token) return;

    try {
      const imported = await StorageManager.importFromJsonFile(token, file);
      loadProject(imported);
      showToast(`Imported brainstorm: "${imported.title}"`, 'success');
    } catch (err) {
      showToast(`Import failed: ${err.message}`, 'error');
    }
    fileImport.value = ''; // reset
  });

  // Canvas zoom/recenter
  btnRecenter.addEventListener('click', () => {
    if (currentProject) {
      canvasInstance.centerOnNode(currentProject.rootNode);
    }
  });
  
  btnZoomIn.addEventListener('click', () => {
    canvasInstance.scale = Math.min(canvasInstance.scale * 1.2, 2.5);
    canvasInstance.updateTransform();
  });
  
  btnZoomOut.addEventListener('click', () => {
    canvasInstance.scale = Math.max(canvasInstance.scale / 1.2, 0.4);
    canvasInstance.updateTransform();
  });

  // Canvas Node modifiers
  btnAddNode.addEventListener('click', () => {
    const sel = canvasInstance.getSelectedNode();
    if (sel) {
      addNewSubtopic(sel.id, 'New Node');
    }
  });

  btnDeleteNode.addEventListener('click', () => {
    const sel = canvasInstance.getSelectedNode();
    if (sel) {
      deleteNode(sel.id);
    }
  });

  btnExportSvg.addEventListener('click', exportSvgImage);

  // Quick-add within panel
  btnAddChildSubmit.addEventListener('click', () => {
    const sel = canvasInstance.getSelectedNode();
    const val = inputNewChildTitle.value;
    if (sel && val) {
      addNewSubtopic(sel.id, val);
      inputNewChildTitle.value = '';
    }
  });

  inputNewChildTitle.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      btnAddChildSubmit.click();
    }
  });

  // Close Editor panel
  document.getElementById('btn-close-editor').addEventListener('click', () => {
    editorPanel.classList.add('collapsed');
  });

  // AI Expand subtopics button
  btnGeminiExpand.addEventListener('click', expandNodeWithAI);

  // Preset writing prompt injection
  const presets = document.querySelectorAll('[data-preset]');
  presets.forEach(btn => {
    btn.addEventListener('click', () => {
      textareaCustomPrompt.value = btn.getAttribute('data-preset');
    });
  });

  // Write content draft button
  btnGeminiWrite.addEventListener('click', writeDraftWithAI);

  // Copy output to clipboard
  btnCopyOutput.addEventListener('click', () => {
    const text = aiOutput.innerText;
    if (text && text !== 'AI text will be written here...') {
      navigator.clipboard.writeText(text)
        .then(() => showToast('Copied to clipboard!', 'success'))
        .catch(err => showToast(`Copy failed: ${err.message}`, 'error'));
    }
  });
}

// --- Initialization & Flow Control ---

window.addEventListener('DOMContentLoaded', async () => {
  // Initialize Canvas
  canvasInstance = new MindMapCanvas(svgCanvas, {
    onNodeSelected: (id) => {
      openEditorPanel(id);
    },
    onNodeDoubleClicked: (id) => {
      expandNodeWithAI();
    }
  });

  // Setup UI event listeners
  setupEvents();
  lucide.createIcons();

  // Session check
  if (StorageManager.isLoggedIn()) {
    const user = StorageManager.getUser();
    setupUserSessionUI(user ? user.username : 'Active User');
    landingPage.classList.add('fade-out');
    demoBanner.style.display = 'none';
    await syncUserProjects();
  } else {
    // Show Landing welcome Page (default state, Auth modal stays closed until clicked)
    landingPage.classList.remove('fade-out');
    authModal.classList.remove('active');
  }
});
