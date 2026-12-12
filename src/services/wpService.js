const { getTopMenuSecondary } = require('../controller/postController');
const wpClient = require('../utils/wpClient');
const wpService = {
    getLatestPosts: async (count = 5) => {
        const query = `
            query GetLatest($count: Int) {
                posts(first: $count) {
                    nodes {
                        title
                        slug
                      	id
                        date
                        featuredImage{
                          node{
                            sourceUrl 
                            altText
                          }
                        }
                        categories {
                            nodes {
                                id
                                slug
                                name
                                ancestors {
                                    nodes {
                                        id
                                        slug
                                        name
                                    }
                                }
                            }
                        }
                    }
                }
            }
        `;
        const data = await wpClient(query, { count });
        return data.posts.nodes;
    },
    getHomepageData: async () => {
        // ── STEP 1: INITIAL GRAPHQL CALL (LATEST POSTS + THE CONTROL MAP) ──
        const initialQuery = `
    query GetBFFHomeBaselines {
        latestPosts: posts(first: 17, where: { orderby: { field: DATE, order: DESC } }) {
            nodes {
                title
                slug
                excerpt
                date
                author {
                  node {
                    firstName
                    lastName
                  }
                }
                featuredImage {
                    node {
                        sourceUrl
                    }
                }
                categories {
                    nodes {
                        id
                        slug
                        name
                        ancestors {
                            nodes {
                                id
                                slug
                                name
                            }
                        }
                    }
                }
            }
        }
        page(id: "home-page-setting", idType: URI) {
            homepageLayoutConfig {
                newsTicker
                homepageSections {
                    nodes {
                        id
                        name
                        slug
                    }
                }
            }
        }
    }
`;

        const initialData = await wpClient(initialQuery);
        const latestPosts = initialData?.latestPosts?.nodes || [];
        const layoutConfig = initialData?.page?.homepageLayoutConfig?.homepageSections?.nodes || [];
        const newsTicker = initialData?.page?.homepageLayoutConfig?.newsTicker || "";

        // If no dynamic categories are selected, return early with just the latest posts
        if (!layoutConfig.length) {
            return { latestPosts, dynamicSections: [], newsTicker };
        }

        // ── STEP 2: FIXED REUSABLE ROOT POSTS QUERY USING SLUG STRING VARIABLE ──
        // FIX: Changed variable type from $categoryName to $categorySlug
        const categoryQuery = `
    query GetBFFCategoryPosts($categorySlug: String!) {
        posts(first: 7, where: { categoryName: $categorySlug, orderby: { field: DATE, order: DESC } }) {
            nodes {
                title
                slug
                date
                author {
                  node {
                    firstName
                    lastName
                  }
                }
                featuredImage {
                    node {
                        sourceUrl
                    }
                }
                categories {
                    nodes {
                        id
                        slug
                        name
                        ancestors {
                            nodes {
                                id
                                slug
                                name
                            }
                        }
                    }
                }
            }
        }
    }
`;

        // ── STEP 3: EXECUTE PARALLEL CONCURRENT CALLS VIA PROMISE.ALL ──
        const dynamicSections = await Promise.all(
            layoutConfig.map(async (category) => {
                try {
                    // FIX: Pass category.slug (e.g., "lifestyle") instead of category.name (e.g., "लाइफस्टाइल")
                    const categoryData = await wpClient(categoryQuery, { categorySlug: category.slug });
                    const posts = categoryData?.posts?.nodes || [];

                    return {
                        id: category.id,
                        name: category.name, // Preserves the localized title (Hindi text) for frontend display components
                        slug: category.slug,
                        posts: posts
                    };
                } catch (error) {
                    console.error(`Failed loading section data for block: ${category.name}`, error);
                    return {
                        id: category.id,
                        name: category.name,
                        slug: category.slug,
                        posts: []
                    };
                }
            })
        );

        // ── STEP 4: RETURN THE INTEGRATED PAYLOAD PACKAGE ──
        // Shape is identical to your original output, preserving zero-downtime frontend continuity
        return {
            latestPosts,
            dynamicSections,
            newsTicker
        };
    },
    getPostBySlug: async (slug) => {
        const query = `
            query GetPost($id: ID!) {
                post(id: $id, idType: SLUG) {
                    title
                    content
                    date
                    excerpt
                    featuredImage {
                        node { sourceUrl altText }
                    }
                    author {
                        node { name avatar { url } }
                    }
                    coAuthors {
                        name
                        slug
                        firstName
                        lastName
                        avatar
                    }
                    categories {
                    nodes {
                        id
                        slug
                        name
                        ancestors {
                        nodes {
                            id
                            slug
                            name
                        }
                        }
                    }
                    }
                    # This is your Rank Math SEO shield
                    seo {
                        title
                        focusKeywords
                        description
                        fullHead
                    }
                }
            }
        `;
        const data = await wpClient(query, { id: slug });
        return data.post;
    },
    getAuthorBySlug: async (slug, after = null) => {
        // UPDATED: Added $after variable support and nested pageInfo tracking within the user posts schema
        const query = `
        query GetAuthor($id: ID!, $after: String) {
            user(id: $id, idType: SLUG) {
                name
                description
                avatar { url }
                                    
                # Getting the paginated posts written by this author
                posts(first: 20, after: $after) {
                    pageInfo {
                        hasNextPage
                        endCursor
                    }
                    nodes {
                        title
                        slug
                        date
                        featuredImage { node { sourceUrl } }
                        categories {
                            nodes {
                                slug
                            }
                        }
                    }
                }
                # SEO for the author page (Rank Math)
                seo {
                    title
                    description
                    focusKeywords
                    fullHead
                }
            }
        }
    `;

        try {
            const variables = {
                id: slug,
                after: after // Will pass null on page load, or the active base64 string on scroll events
            };

            const data = await wpClient(query, variables);

            // Fallback safety gate to prevent frontend mapping crashes if the author has no posts
            if (data?.user && !data.user.posts) {
                data.user.posts = { pageInfo: { hasNextPage: false, endCursor: null }, nodes: [] };
            }

            return data?.user || null;
        } catch (error) {
            console.error(`Failed to fetch Hindi author details for slug: ${slug}`, error);
            return null;
        }
    },
    getTagBySlug: async (slug, after = null) => {
        // UPDATED: Added $after variable support and nested pageInfo tracking within the tag posts schema
        const query = `
        query GetTag($id: ID!, $after: String) {
            tag(id: $id, idType: SLUG) {
                name
                description
                count
                slug
                # Getting the paginated posts for this topic
                posts(first: 20, after: $after) {
                    pageInfo {
                        hasNextPage
                        endCursor
                    }
                    nodes {
                        title
                        slug
                        date
                        categories {
                          nodes {
                            name
                            slug
                            ancestors {
                              nodes {
                                name
                                slug
                              }
                            }
                          }
                        }
                        featuredImage { node { sourceUrl } }
                    }
                }
                # Rank Math SEO for the topic page
                seo {
                    title
                    description
                    fullHead
                }
            }
        }
    `;

        try {
            const variables = {
                id: slug,
                after: after // Will evaluate to null on first paint, or carry the base64 cursor token string
            };

            const data = await wpClient(query, variables);

            // Fallback safety barrier to prevent client interface crashes if structural tags are empty
            if (data?.tag && !data.tag.posts) {
                data.tag.posts = { pageInfo: { hasNextPage: false, endCursor: null }, nodes: [] };
            }

            return data?.tag || null;
        } catch (error) {
            console.error(`Failed to fetch Hindi tag details for slug: ${slug}`, error);
            return null;
        }
    },
    getCategoryDetail: async (slug, after = null) => {
        const metaQuery = `
            query GetCategoryMetaOnly($slug: ID!) {
            category(id: $slug, idType: SLUG) {
                name
                description
                count
                slug
                termTaxonomyId
                seo {
                title
                description
                fullHead
                }
            }
            }
        `;

        // UPDATED: Added $after variable support and fetched pageInfo object properties
        const postsQuery = `
        query GetPostsByResolvedName($categoryTermTaxanomyID: Int!, $after: String) {
          posts(
            first: 20, 
            where: { categoryId: $categoryTermTaxanomyID, orderby: { field: DATE, order: DESC } },
            after: $after
          ) {
            pageInfo {
              hasNextPage
              endCursor
            }
            nodes {
              title
              slug
              date
              featuredImage {
                node {
                  sourceUrl
                }
              }
              categories {
                nodes {
                  id
                  slug
                  name
                  ancestors {
                    nodes {
                      id
                      slug
                      name
                    }
                  }
                }
              }
            }
          }
        }
    `;

        try {
            // 1. Fetch metadata
            const metaData = await wpClient(metaQuery, { slug });
            const category = metaData?.category;

            if (!category) return null;

            // 2. Fetch posts by resolved category name dynamically matching cursors
            try {
                const postsVariables = {
                    categoryTermTaxanomyID: category.termTaxonomyId,
                    after: after // Pass the query string token dynamically down to WPGraphQL
                };

                const postsData = await wpClient(postsQuery, postsVariables);

                // Attaches structural layout containing pageInfo fallback configurations smoothly
                category.posts = postsData?.posts || { pageInfo: { hasNextPage: false, endCursor: null }, nodes: [] };
            } catch (postError) {
                console.error(`Failed to fetch paginated posts for Hindi resolved category: ${category.name}`, postError);
                category.posts = { pageInfo: { hasNextPage: false, endCursor: null }, nodes: [] };
            }

            return category;
        } catch (error) {
            console.error(`Failed to fetch Hindi category details for slug: ${slug}`, error);
            return null;
        }
    },
    getTopMenu: async () => {
        const query = `
            query GetMenus {
                topMenu: menuItems(first: 100, where: {location: TOP_NAV}) {
                    nodes {
                    key: id
                    label
                    parentId
                    path
                    childItems{
                        nodes{
                        label
                        path
                        }
                    }
                    }
                }
            }
        `;
        const data = await wpClient(query);
        return data?.topMenu || null;
    },
    getTopMenuPrimary: async () => {
        const query = `
            query GetMenus {
                topMenu: menuItems(first: 100, where: {location: WEB_MAIN_MENU}) {
                    nodes {
                    key: id
                    label
                    parentId
                    path
                    childItems{
                        nodes{
                        label
                        path
                        }
                    }
                    }
                }
            }
        `;
        const data = await wpClient(query);
        return data?.topMenu || null;
    },
    getTopMenuSecondary: async () => {
        const query = `
            query GetMenus {
                topMenu: menuItems(first: 100, where: {location: WEB_HAM_MENU}) {
                    nodes {
                    key: id
                    label
                    parentId
                    path
                    childItems{
                        nodes{
                        label
                        path
                        }
                    }
                    }
                }
            }
        `;
        const data = await wpClient(query);
        return data?.topMenu || null;
    },
    getSitemapFromWP: async () => {
        const query = `query GetLatest1000PostsWithSubcategories {
        posts(
            first: 1000
            where: { orderby: { field: DATE, order: DESC } }
        ) {
            nodes {
            slug
            modified
            categories {
                nodes {
                name
                slug
                ancestors {
                    nodes {
                    name
                    slug
                    id
                    }
                }
                }
            }
            }
        }
        }`;
        const data = await wpClient(query);
        return data?.posts || null;

    },
    getNewsSitemapWP: async () => {
        const query = `query GetRecentPosts($year: Int!, $month: Int!, $day: Int!) {
        posts(where: {
            dateQuery: {
                after: {
                    year: $year
                    month: $month
                    day: $day
                }
                inclusive: true
            }
        }) {
            nodes {
                id
                title
                date
                uri
              categories{
                nodes{
                  name
                  slug
                  ancestors{
                    nodes{
                      name
                      slug
                    }
                  }
                }
              }
              seo{
                focusKeywords
              }
              featuredImage{
                node{
                  sourceUrl
                  caption
                }
              }
            }
        }
    }`;

        // 1. Calculate the date exactly 2 days ago
        const twoDaysAgo = new Date();
        twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

        // 2. Format the variables for WPGraphQL
        const variables = {
            year: twoDaysAgo.getFullYear(),
            month: twoDaysAgo.getMonth() + 1, // JavaScript months are 0-11; WordPress expects 1-12
            day: twoDaysAgo.getDate()
        };

        const data = await wpClient(query, variables);

        return data?.posts?.nodes || null;
    },
    getrssWP: async () => {
        const query = `query GetRecentPosts($year: Int!, $month: Int!, $day: Int!) {
        posts(where: {
            dateQuery: {
                after: {
                    year: $year
                    month: $month
                    day: $day
                }
                inclusive: true
            }
        }) {
            nodes {
                id
                title
                date
                slug
              	content
              	author{
                  node{
                    firstName
                    lastName
                    slug
                  }
                }
              categories{
                nodes{
                  name
                  slug
                  ancestors{
                    nodes{
                      name
                      slug
                    }
                  }
                }
              }
              seo{
                focusKeywords
              }
              featuredImage{
                node{
                  sourceUrl
                  caption
                }
              }
            }
        }
    }`;

        // 1. Calculate the date exactly 2 days ago
        const twoDaysAgo = new Date();
        twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

        // 2. Format the variables for WPGraphQL
        const variables = {
            year: twoDaysAgo.getFullYear(),
            month: twoDaysAgo.getMonth() + 1, // JavaScript months are 0-11; WordPress expects 1-12
            day: twoDaysAgo.getDate()
        };

        const data = await wpClient(query, variables);

        return data?.posts?.nodes || null;
    },
    getPostBySlug: async (slug) => {
        const query = `
            query GetPost($id: ID!) {
                post(id: $id, idType: SLUG) {
                    title
                    id
                    content
                    date
                    modified
                    excerpt
                    tags{
                      nodes{
                        name
                        slug
                      }
                    }
                    featuredImage {
                        node { sourceUrl altText caption }
                    }
                    author {
                        node { name slug avatar { url } }
                    }
                    coAuthors {
                        name
                        slug
                        firstName
                        lastName
                        avatar
                    }
                    categories {
                    nodes {
                        id
                        slug
                        name
                        ancestors {
                        nodes {
                            id
                            slug
                            name
                        }
                        }
                    }
                    }
                    # This is your Rank Math SEO shield
                    seo {
                        title
                        focusKeywords
                        description
                        fullHead
                    }
                }
            }
        `;
        const data = await wpClient(query, { id: slug });
        return data.post;
    },
    searchPostsByTitle: async (searchTerm, after = null) => {
        // GraphQL query targets posts matching the search string, ordered chronologically
            const searchPostsQuery = `
            query SearchPostsByKeyword($searchTerm: String!, $after: String) {
              posts(
                first: 20
                where: { search: $searchTerm, orderby: { field: DATE, order: DESC } }
                after: $after
              ) {
                pageInfo {
                  hasNextPage
                  endCursor
                }
                nodes {
                  title
                  slug
                  date
                  featuredImage {
                    node {
                      sourceUrl
                    }
                  }
                  categories {
                    nodes {
                      id
                      slug
                      name
                      ancestors {
                        nodes {
                          id
                          slug
                          name
                        }
                      }
                    }
                  }
                }
              }
            }
        `;

        try {
            const variables = {
                searchTerm: searchTerm,
                after: after // evaluates to null on page 1, and carries base64 tokens on subsequent scrolls
            };

            const data = await wpClient(searchPostsQuery, variables);

            // Structured package mapping perfectly matches the pagination payload contracts of your other loops
            return data?.posts || { pageInfo: { hasNextPage: false, endCursor: null }, nodes: [] };
        } catch (error) {
            console.error(`Failed to execute WPGraphQL keyword search logic for: "${searchTerm}"`, error);
            return { pageInfo: { hasNextPage: false, endCursor: null }, nodes: [] };
        }
    }
};

module.exports = wpService;