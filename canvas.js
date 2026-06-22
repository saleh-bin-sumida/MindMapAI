/* canvas.js - MindMap SVG Canvas & Layout Engine */

export class MindMapCanvas {
  constructor(svgElement, options = {}) {
    this.svg = svgElement;
    this.viewport = svgElement.querySelector('#viewport-g') || this.createViewport();
    this.linksGroup = this.viewport.querySelector('#links-group') || this.createGroup('links-group');
    this.nodesGroup = this.viewport.querySelector('#nodes-group') || this.createGroup('nodes-group');
    
    this.options = {
      nodeWidth: 220,
      nodeHeight: 80,
      xSpacing: 320,
      ySpacing: 110,
      ...options
    };
    
    // Pan & Zoom state
    this.panX = window.innerWidth / 2 - this.options.nodeWidth / 2 - 150; // offset a bit to the left to balance sidebar
    this.panY = window.innerHeight / 2 - this.options.nodeHeight / 2;
    this.scale = 1.0;
    this.isDragging = false;
    this.startX = 0;
    this.startY = 0;
    
    // Core data references
    this.nodes = {};
    this.rootId = null;
    this.selectedNodeId = null;
    
    // Callback handlers
    this.onNodeSelected = options.onNodeSelected || (() => {});
    this.onNodeDoubleClicked = options.onNodeDoubleClicked || (() => {});
    
    this.initEvents();
    this.updateTransform();
  }

  createViewport() {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.id = 'viewport-g';
    this.svg.appendChild(g);
    return g;
  }

  createGroup(id) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.id = id;
    this.viewport.appendChild(g);
    return g;
  }

  initEvents() {
    // Panning events
    this.svg.addEventListener('pointerdown', (e) => {
      // Only pan if we clicked the background svg or a non-interactive element
      if (e.target === this.svg || e.target.id === 'viewport-g') {
        this.isDragging = true;
        this.startX = e.clientX - this.panX;
        this.startY = e.clientY - this.panY;
        this.svg.setPointerCapture(e.pointerId);
      }
    });

    this.svg.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      this.panX = e.clientX - this.startX;
      this.panY = e.clientY - this.startY;
      this.updateTransform();
    });

    this.svg.addEventListener('pointerup', (e) => {
      if (this.isDragging) {
        this.isDragging = false;
        this.svg.releasePointerCapture(e.pointerId);
      }
    });

    // Zooming events
    this.svg.addEventListener('wheel', (e) => {
      e.preventDefault();
      
      const zoomFactor = 1.1;
      const oldScale = this.scale;
      
      if (e.deltaY < 0) {
        this.scale = Math.min(this.scale * zoomFactor, 2.5);
      } else {
        this.scale = Math.max(this.scale / zoomFactor, 0.4);
      }
      
      // Zoom centering on mouse pointer
      const rect = this.svg.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      
      this.panX = mouseX - (mouseX - this.panX) * (this.scale / oldScale);
      this.panY = mouseY - (mouseY - this.panY) * (this.scale / oldScale);
      
      this.updateTransform();
    }, { passive: false });
  }

  updateTransform() {
    this.viewport.setAttribute('transform', `translate(${this.panX}, ${this.panY}) scale(${this.scale})`);
  }

  centerOnNode(nodeId) {
    const node = this.nodes[nodeId];
    if (!node) return;
    
    const rect = this.svg.getBoundingClientRect();
    const targetX = rect.width / 2 - this.options.nodeWidth / 2;
    // Offset slightly if sidebar is open
    const sidebarOffset = document.querySelector('.side-panel').classList.contains('collapsed') ? 0 : this.options.nodeWidth / 2;
    
    this.panX = (targetX - sidebarOffset) - node.x * this.scale;
    this.panY = (rect.height / 2 - this.options.nodeHeight / 2) - node.y * this.scale;
    
    this.updateTransform();
  }

  resetView() {
    this.scale = 1.0;
    const rect = this.svg.getBoundingClientRect();
    const sidebarOffset = document.querySelector('.side-panel').classList.contains('collapsed') ? 0 : 150;
    this.panX = (rect.width / 2) - (this.options.nodeWidth / 2) - sidebarOffset;
    this.panY = (rect.height / 2) - (this.options.nodeHeight / 2);
    
    if (this.rootId && this.nodes[this.rootId]) {
      // Anchor from root coordinates
      this.panX -= this.nodes[this.rootId].x;
      this.panY -= this.nodes[this.rootId].y;
    }
    
    this.updateTransform();
  }

  setData(nodes, rootId) {
    this.nodes = nodes;
    this.rootId = rootId;
    this.render();
  }

  /**
   * Tree Layout Algorithm
   * Distributes children to the Left and Right of the root node,
   * then lays out descendants outwards recursively to prevent overlaps.
   */
  calculateLayout() {
    if (!this.rootId || !this.nodes[this.rootId]) return;

    const root = this.nodes[this.rootId];
    root.x = 0;
    root.y = 0;
    
    if (!root.children || root.children.length === 0) return;

    // 1. Recursive helper to compute subtree sizes (height occupied by descendants)
    const computeSubtreeHeights = (nodeId) => {
      const node = this.nodes[nodeId];
      if (!node) return 0;
      
      if (!node.expanded || !node.children || node.children.length === 0) {
        node.subtreeHeight = this.options.ySpacing;
        return node.subtreeHeight;
      }
      
      let totalHeight = 0;
      node.children.forEach(childId => {
        totalHeight += computeSubtreeHeights(childId);
      });
      
      node.subtreeHeight = Math.max(totalHeight, this.options.ySpacing);
      return node.subtreeHeight;
    };
    
    computeSubtreeHeights(this.rootId);

    // 2. Split root's children into Left and Right lists to balance layout
    const leftChildren = [];
    const rightChildren = [];
    
    root.children.forEach((childId, index) => {
      // Alternate left and right for balance
      if (index % 2 === 0) {
        rightChildren.push(childId);
      } else {
        leftChildren.push(childId);
      }
    });

    // 3. Position descendants recursively in specified direction (1 = Right, -1 = Left)
    const positionSubtree = (nodeId, direction) => {
      const node = this.nodes[nodeId];
      if (!node || !node.expanded || !node.children || node.children.length === 0) return;
      
      const totalHeight = node.children.reduce((sum, cid) => sum + (this.nodes[cid]?.subtreeHeight || 0), 0);
      let startY = node.y - totalHeight / 2;
      
      node.children.forEach(childId => {
        const child = this.nodes[childId];
        if (!child) return;
        
        child.x = node.x + direction * this.options.xSpacing;
        child.y = startY + child.subtreeHeight / 2;
        
        positionSubtree(childId, direction);
        startY += child.subtreeHeight;
      });
    };

    // Position Right side subtrees
    if (rightChildren.length > 0) {
      const totalRightHeight = rightChildren.reduce((sum, cid) => sum + this.nodes[cid].subtreeHeight, 0);
      let startY = root.y - totalRightHeight / 2;
      
      rightChildren.forEach(childId => {
        const child = this.nodes[childId];
        child.x = root.x + this.options.xSpacing;
        child.y = startY + child.subtreeHeight / 2;
        positionSubtree(childId, 1);
        startY += child.subtreeHeight;
      });
    }

    // Position Left side subtrees
    if (leftChildren.length > 0) {
      const totalLeftHeight = leftChildren.reduce((sum, cid) => sum + this.nodes[cid].subtreeHeight, 0);
      let startY = root.y - totalLeftHeight / 2;
      
      leftChildren.forEach(childId => {
        const child = this.nodes[childId];
        child.x = root.x - this.options.xSpacing;
        child.y = startY + child.subtreeHeight / 2;
        positionSubtree(childId, -1);
        startY += child.subtreeHeight;
      });
    }
  }

  render() {
    // 1. Compute positions
    this.calculateLayout();
    
    // 2. Clear current elements
    this.linksGroup.innerHTML = '';
    this.nodesGroup.innerHTML = '';
    
    if (!this.rootId) return;

    // 3. Draw links and nodes
    const drawList = (nodeId) => {
      const node = this.nodes[nodeId];
      if (!node) return;

      // Draw children if expanded
      if (node.expanded && node.children) {
        node.children.forEach(childId => {
          const child = this.nodes[childId];
          if (child) {
            this.drawLink(node, child);
            drawList(childId);
          }
        });
      }
      
      this.drawNode(node);
    };

    drawList(this.rootId);
  }

  drawLink(parent, child) {
    const w = this.options.nodeWidth;
    const h = this.options.nodeHeight;
    
    // Draw links extending from parent edges to child edges
    const isRightSide = child.x > parent.x;
    
    const startX = isRightSide ? parent.x + w : parent.x;
    const startY = parent.y + h / 2;
    
    const endX = isRightSide ? child.x : child.x + w;
    const endY = child.y + h / 2;
    
    // Control points for cubic Bezier
    const dx = Math.abs(endX - startX) * 0.4;
    const cp1x = isRightSide ? startX + dx : startX - dx;
    const cp1y = startY;
    const cp2x = isRightSide ? endX - dx : endX + dx;
    const cp2y = endY;
    
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', `M ${startX} ${startY} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${endX} ${endY}`);
    path.setAttribute('class', `map-link ${this.selectedNodeId === child.id ? 'active' : ''}`);
    this.linksGroup.appendChild(path);
  }

  drawNode(node) {
    const w = this.options.nodeWidth;
    const h = this.options.nodeHeight;
    
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', `node-group ${node.id === this.rootId ? 'root' : ''} ${node.id === this.selectedNodeId ? 'active' : ''} ${node.loading ? 'loading' : ''}`);
    g.setAttribute('data-id', node.id);
    
    // Create foreignObject to embed interactive, styled HTML inside SVG
    const offset = 10;
    const fo = document.createElementNS('http://www.w3.org/2000/svg', 'foreignObject');
    fo.setAttribute('x', node.x - offset);
    fo.setAttribute('y', node.y - offset);
    fo.setAttribute('width', w + offset * 2);
    fo.setAttribute('height', h + offset * 2);
    
    const card = document.createElement('div');
    card.className = 'node-card';
    
    const title = document.createElement('div');
    title.className = 'node-title';
    title.innerText = node.title;
    
    const desc = document.createElement('div');
    desc.className = 'node-desc';
    desc.innerText = node.description || '';
    
    const indicator = document.createElement('div');
    indicator.className = 'node-indicator';
    
    card.appendChild(title);
    card.appendChild(desc);
    card.appendChild(indicator);
    fo.appendChild(card);
    g.appendChild(fo);
    
    // Event listeners
    g.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectNode(node.id);
    });
    
    g.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      this.onNodeDoubleClicked(node.id);
    });
    
    this.nodesGroup.appendChild(g);
  }

  selectNode(id) {
    this.selectedNodeId = id;
    
    // Update node states in DOM
    const groups = this.nodesGroup.querySelectorAll('.node-group');
    groups.forEach(g => {
      const gid = g.getAttribute('data-id');
      if (gid === id) {
        g.classList.add('active');
      } else {
        g.classList.remove('active');
      }
    });
    
    // Refresh connections to highlight path
    this.render();
    
    // Trigger callback
    this.onNodeSelected(id);
  }

  getSelectedNode() {
    return this.nodes[this.selectedNodeId] || null;
  }
}
