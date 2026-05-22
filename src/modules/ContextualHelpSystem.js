/**
 * TPT Building Designer - Contextual Help System
 * Phase 22: In-Application Documentation System
 * 
 * Context sensitive help, documentation lookup,
 * tooltip management, help articles and learning resources
 */

class ContextualHelpSystem {
  constructor() {
    this.articles = new Map();
    this.tooltips = new Map();
    this.contextMapping = new Map();
    this.userViewHistory = new Map();
  }

  /**
   * Register a help article
   */
  registerArticle(id, article) {
    this.articles.set(id, {
      id,
      title: article.title,
      content: article.content,
      category: article.category || 'General',
      tags: article.tags || [],
      relatedArticles: article.related || [],
      difficulty: article.difficulty || 'beginner',
      lastUpdated: Date.now(),
      viewCount: 0
    });
  }

  /**
   * Register tooltip for UI element
   */
  registerTooltip(elementId, tooltip) {
    this.tooltips.set(elementId, {
      elementId,
      title: tooltip.title,
      description: tooltip.description,
      learnMoreArticle: tooltip.articleId || null,
      examples: tooltip.examples || [],
      shortcuts: tooltip.shortcuts || []
    });
  }

  /**
   * Bind context to help article
   */
  bindContext(contextKey, articleId) {
    this.contextMapping.set(contextKey, articleId);
  }

  /**
   * Get article by id
   */
  getArticle(id) {
    if (!this.articles.has(id)) return null;
    
    const article = this.articles.get(id);
    article.viewCount++;
    
    this.userViewHistory.set(id, (this.userViewHistory.get(id) || 0) + 1);
    
    return { ...article };
  }

  /**
   * Get tooltip for UI element
   */
  getTooltip(elementId) {
    if (!this.tooltips.has(elementId)) return null;
    return { ...this.tooltips.get(elementId) };
  }

  /**
   * Get help for current context
   */
  getContextHelp(contextKey) {
    const articleId = this.contextMapping.get(contextKey);
    
    if (articleId) {
      return {
        type: 'article',
        article: this.getArticle(articleId)
      };
    }

    // Search for best matching context
    const matches = [];
    for (const [key, id] of this.contextMapping.entries()) {
      if (contextKey.includes(key) || key.includes(contextKey)) {
        matches.push({ key, id, score: key.length });
      }
    }

    if (matches.length > 0) {
      matches.sort((a, b) => b.score - a.score);
      return {
        type: 'article',
        article: this.getArticle(matches[0].id)
      };
    }

    return {
      type: 'suggestions',
      suggestions: this.searchArticles(contextKey).slice(0, 3)
    };
  }

  /**
   * Search articles
   */
  searchArticles(query) {
    const search = query.toLowerCase();
    const results = [];

    for (const article of this.articles.values()) {
      let score = 0;
      
      if (article.title.toLowerCase().includes(search)) score += 100;
      if (article.tags.some(tag => tag.toLowerCase().includes(search))) score += 50;
      if (article.content.toLowerCase().includes(search)) score += 10;

      if (score > 0) {
        results.push({
          id: article.id,
          title: article.title,
          category: article.category,
          score
        });
      }
    }

    return results.sort((a, b) => b.score - a.score);
  }

  /**
   * Get articles by category
   */
  getArticlesByCategory(category) {
    return Array.from(this.articles.values())
      .filter(a => a.category === category)
      .map(a => ({ id: a.id, title: a.title }));
  }

  /**
   * Get all categories
   */
  getCategories() {
    return [...new Set(Array.from(this.articles.values()).map(a => a.category))];
  }

  /**
   * Get recommended articles for user
   */
  getRecommendations(limit = 5) {
    const viewed = Array.from(this.userViewHistory.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([id]) => id);

    const recommendations = new Set();

    viewed.forEach(id => {
      const article = this.articles.get(id);
      if (article) {
        article.relatedArticles.forEach(relatedId => {
          if (!viewed.includes(relatedId)) {
            recommendations.add(relatedId);
          }
        });
      }
    });

    if (recommendations.size < limit) {
      const popular = Array.from(this.articles.values())
        .sort((a, b) => b.viewCount - a.viewCount)
        .slice(0, limit);
      
      popular.forEach(article => {
        if (!viewed.includes(article.id) && recommendations.size < limit) {
          recommendations.add(article.id);
        }
      });
    }

    return Array.from(recommendations).slice(0, limit).map(id => ({
      id,
      title: this.articles.get(id).title
    }));
  }

  /**
   * Get frequently asked questions
   */
  getFAQ() {
    return Array.from(this.articles.values())
      .filter(a => a.tags.includes('FAQ'))
      .map(a => ({
        id: a.id,
        question: a.title,
        answer: a.content.split('\n')[0]
      }));
  }

  /**
   * Get learning path
   */
  getLearningPath(topic) {
    const path = [];
    
    ['beginner', 'intermediate', 'advanced'].forEach(difficulty => {
      const articles = Array.from(this.articles.values())
        .filter(a => a.category === topic && a.difficulty === difficulty)
        .map(a => ({
          id: a.id,
          title: a.title,
          completed: this.userViewHistory.has(a.id)
        }));
      
      if (articles.length > 0) {
        path.push({
          difficulty,
          articles
        });
      }
    });

    return path;
  }

  /**
   * Export all help content
   */
  exportDocumentation() {
    return {
      generatedAt: Date.now(),
      categories: this.getCategories(),
      articles: Array.from(this.articles.values()),
      tooltips: Array.from(this.tooltips.values())
    };
  }

  getStats() {
    return {
      totalArticles: this.articles.size,
      totalTooltips: this.tooltips.size,
      totalContextBindings: this.contextMapping.size,
      userViewed: this.userViewHistory.size,
      totalViews: Array.from(this.articles.values()).reduce((sum, a) => sum + a.viewCount, 0)
    };
  }
}

export default ContextualHelpSystem;