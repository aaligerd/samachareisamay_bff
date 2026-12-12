const wpService = require('../services/wpService');

const postController = {
    // Controller for fetching the latest posts
    getLatestPosts: async (req, res) => {
        try {
            // We can even allow the frontend to specify the count via query params
            // e.g., /api/posts/latest?limit=10
            const limit = parseInt(req.query.limit) || 5;

            const posts = await wpService.getLatestPosts(limit);

            // Send the clean data back to Next.js
            res.status(200).json({
                success: true,
                data: posts
            });
        } catch (error) {
            console.error('Controller Error:', error.message);
            res.status(500).json({
                success: false,
                message: 'Failed to retrieve posts from CMS'
            });
        }
    },
    getHomeData: async (req, res) => {
        try {
            const homeData = await wpService.getHomepageData();
            res.status(200).json({
                success: true,
                data: homeData
            });
        } catch (error) {
            res.status(500).json({ success: false, message: 'Homepage data fetch failed' });
        }
    },
    getPostDetail: async (req, res) => {
        try {
            const { slug } = req.params; // From /api/posts/:slug
            const post = await wpService.getPostBySlug(slug);

            if (!post) {
                return res.status(404).json({
                    success: false,
                    message: 'Article not found'
                });
            }

            res.status(200).json({
                success: true,
                data: post
            });
        } catch (error) {
            console.error('BFF Post Detail Error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },
    getAuthorDetail: async (req, res) => {
    try {
        const { slug } = req.params;
        // Intercept the optional cursor token string from the scrolling request
        const { after } = req.query;

        // Pass both parameters down into your Hindi WordPress author service engine
        const author = await wpService.getAuthorBySlug(slug, after || null);

        if (!author) {
            return res.status(404).json({ success: false, message: 'Author not found' });
        }

        res.status(200).json({
            success: true,
            data: author
        });
    } catch (error) {
        console.error('BFF Hindi Author Detail Pagination Error:', error);
        res.status(500).json({ success: false, message: 'Error fetching author data' });
    }
    },
    getTagDetail: async (req, res) => {
        try {
            const { slug } = req.params;
            // Intercept the optional cursor query string value from the dynamic scroll trigger
            const { after } = req.query;

            // Pass both parameters down to your Hindi WordPress tag service module
            const tag = await wpService.getTagBySlug(slug, after || null);

            if (!tag) {
                return res.status(404).json({ success: false, message: 'Topic not found' });
            }

            res.status(200).json({
                success: true,
                data: tag
            });
        } catch (error) {
            console.error('BFF Hindi Tag Detail Pagination Error:', error);
            res.status(500).json({ success: false, message: 'Error fetching topic data' });
        }
    },
    getCategoryDetail: async (req, res) => {
        try {
            const { slug } = req.params;
            // Intercept the optional cursor string from the query parameters
            const { after } = req.query;

            // Pass both parameters into your Hindi WordPress service module
            const categoryArticles = await wpService.getCategoryDetail(slug, after || null);

            if (!categoryArticles) {
                return res.status(404).json({ success: false, message: 'Category not found' });
            }

            res.status(200).json({
                success: true,
                data: categoryArticles
            });
        } catch (error) {
            console.error('BFF Hindi Category Detail Pagination Error:', error);
            res.status(500).json({ success: false, message: 'Error fetching topic data' });
        }
    },
    getTopMenuData: async (req, res) => {
        try {
            const topMenuItems = await wpService.getTopMenu();

            if (!topMenuItems) {
                return res.status(404).json({ success: false, message: 'top menu items' });
            }

            res.status(200).json({
                success: true,
                data: topMenuItems
            });
        } catch (error) {
            console.error('BFF Top Menu Detail Error:', error);
            res.status(500).json({ success: false, message: 'Error fetching top menu data' });
        }
    },
    getTopMenuPrimary: async (req, res) => {
        try {
            const topMenuItems = await wpService.getTopMenuPrimary();

            if (!topMenuItems) {
                return res.status(404).json({ success: false, message: 'top primary menu items' });
            }

            res.status(200).json({
                success: true,
                data: topMenuItems
            });
        } catch (error) {
            console.error('BFF Top Menu Detail Error:', error);
            res.status(500).json({ success: false, message: 'Error fetching top menu data' });
        }
    },
    getTopMenuSecondary: async (req, res) => {
        try {
            const topMenuItems = await wpService.getTopMenuSecondary();

            if (!topMenuItems) {
                return res.status(404).json({ success: false, message: 'top primary menu items' });
            }

            res.status(200).json({
                success: true,
                data: topMenuItems
            });
        } catch (error) {
            console.error('BFF Top Menu Detail Error:', error);
            res.status(500).json({ success: false, message: 'Error fetching top menu data' });
        }
    },
    getHomePageSection: async (req, res) => {
        try {
            const topMenuItems = await wpService.getHomePageSectionData();

            if (!topMenuItems) {
                return res.status(404).json({ success: false, message: 'top menu items' });
            }

            res.status(200).json({
                success: true,
                data: topMenuItems
            });
        } catch (error) {
            console.error('BFF Top Menu Detail Error:', error);
            res.status(500).json({ success: false, message: 'Error fetching top menu data' });
        }
    },
    getSitemapUrls: async (req, res) => {
        try {
            const topMenuItems = await wpService.getSitemapFromWP();

            if (!topMenuItems) {
                return res.status(404).json({ success: false, message: 'top menu items' });
            }

            res.status(200).json({
                success: true,
                data: topMenuItems
            });
        } catch (error) {
            console.error('BFF Top Menu Detail Error:', error);
            res.status(500).json({ success: false, message: 'Error fetching top menu data' });
        }
    },
    getNewsSitemaps: async (req, res) => {
        try {
            const topMenuItems = await wpService.getNewsSitemapWP();

            if (!topMenuItems) {
                return res.status(404).json({ success: false, message: 'news sitemap' });
            }

            res.status(200).json({
                success: true,
                data: topMenuItems
            });
        } catch (error) {
            console.error('BFF Top Menu Detail Error:', error);
            res.status(500).json({ success: false, message: 'Error fetching news sitemap' });
        }
    },
    getRssSitemaps: async (req, res) => {
        try {
            const topMenuItems = await wpService.getrssWP();

            if (!topMenuItems) {
                return res.status(404).json({ success: false, message: 'rss sitemap' });
            }

            res.status(200).json({
                success: true,
                data: topMenuItems
            });
        } catch (error) {
            console.error('BFF Top Menu Detail Error:', error);
            res.status(500).json({ success: false, message: 'Error fetching rss sitemap' });
        }
    },
    getPostDetailWithRelatedPost: async (req, res) => {
        try {
            const { slug } = req.params; // From /api/posts/:slug
            const post = await wpService.getPostBySlug(slug);
            if(!post){
                return res.status(500).json({ success: false, message: 'No Article Found' });
            }
            const relatedPost = await wpService.getLatestPosts(10);
            const post_id = post.id ? post.id : "";
            const filtered_related_post = relatedPost.filter(post => {
                return post.id != post_id;
            });
            filtered_related_post.map(post => {
            })
            if (!post) {
                return res.status(404).json({
                    success: false,
                    message: 'Article not found'
                });
            }
            post.related_post = filtered_related_post;

            res.status(200).json({
                success: true,
                data: post
            });
        } catch (error) {
            console.error('BFF Post Detail Error:', error);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    },
    getSearchPosts: async (req, res) => {
        try {
            const { q, after } = req.query;

            // Validation gate: Prevent empty server executions on accidental blank search fires
            if (!q || q.trim() === "") {
                return res.status(400).json({
                    success: false,
                    message: 'Search query parameter string "q" is completely empty.'
                });
            }

            // Forward parameters down to the isolated WordPress service wrapper block
            const searchResults = await wpService.searchPostsByTitle(q.trim(), after || null);

            if (!searchResults) {
                return res.status(404).json({ success: false, message: 'No matching records discovered.' });
            }

            res.status(200).json({
                success: true,
                data: searchResults
            });
        } catch (error) {
            console.error('BFF Post Title Search Execution Error:', error);
            res.status(500).json({ success: false, message: 'Internal server error processing search.' });
        }
    }
};

module.exports = postController;