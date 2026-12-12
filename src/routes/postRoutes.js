const express = require('express');
const router = express.Router();
const postController = require('../controller/postController');


router.get('/latest', postController.getLatestPosts);
router.get('/home', postController.getHomeData);
router.get('/detail/:slug', postController.getPostDetailWithRelatedPost);
router.get('/author/:slug', postController.getAuthorDetail);
router.get('/topic/:slug', postController.getTagDetail);
router.get('/category/:slug', postController.getCategoryDetail);
router.get('/topmenu/', postController.getTopMenuData);
router.get('/topmenu/primary', postController.getTopMenuPrimary);
router.get('/topmenu/secondary', postController.getTopMenuSecondary);
router.get('/homepagesections/', postController.getHomePageSection);
router.get('/sitemap/', postController.getSitemapUrls);

router.get('/newssitemap/', postController.getNewsSitemaps);
router.get('/rss', postController.getRssSitemaps);

router.get('/search', postController.getSearchPosts);



module.exports = router;