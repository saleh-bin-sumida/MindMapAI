/* gemini.js - Refactored Client API proxy client */

export const GeminiClient = {
  /**
   * Expands a node by asking our Express backend to contact Gemini.
   * 
   * @param {string} token - User's JWT session token.
   * @param {string[]} nodePath - Path list of topics from root to selected node.
   * @param {string[]} existingSubtopics - List of subtopic names already under this node.
   */
  async expandNode(token, nodePath, existingSubtopics = []) {
    if (!token) throw new Error('You must be logged in.');

    try {
      const response = await fetch('/api/ai/expand', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ nodePath, existingSubtopics })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return result.subtopics || [];
    } catch (error) {
      console.error("Error expanding node via backend:", error);
      throw error;
    }
  },

  /**
   * Generates prose content using our server-side Gemini writing assistant proxy.
   * 
   * @param {string} token - User's JWT session token.
   * @param {string[]} nodePath - Path list of topics from root to selected node.
   * @param {string} instruction - What format/style the user wants the generated text to have.
   */
  async generateWritingAssist(token, nodePath, instruction) {
    if (!token) throw new Error('You must be logged in.');

    try {
      const response = await fetch('/api/ai/write', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ nodePath, instruction })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return result.text;
    } catch (error) {
      console.error("Error writing content via backend:", error);
      throw error;
    }
  }
};
