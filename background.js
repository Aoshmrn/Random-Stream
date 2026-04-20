let streamPool = [];
let currentQuery = null;
const TWITCH_CLIENT_ID = "kd1unb4b3q4t58fwlpcbzcbnm76a8fp";

async function fetchKickStreams(lang, categoryId) {
    let pool = [];
    let currentCursor = "";

    for (let i = 0; i < 10; i++) {
        let url = 'https://web.kick.com/api/v1/livestreams?limit=100&sort=viewer_count_desc';
        if (lang !== 'all') url += `&language=${lang}`;
        if (categoryId) url += `&category_id=${categoryId}`;
        if (currentCursor) url += `&after=${encodeURIComponent(currentCursor)}`;

        try {
            const res = await fetch(url, { headers: { "accept": "application/json" } });
            if (!res.ok) break;
            const data = await res.json();
            const streams = data?.data?.livestreams;

            if (!streams || !Array.isArray(streams)) break;

            const formatted = streams.map(s => ({
                platform: "kick",
                url: `https://kick.com/${s.channel.slug}`,
                slug: s.channel.slug,
                viewers: s.viewer_count,
                category: s.category?.name || "N/A"
            }));

            pool = pool.concat(formatted);
            currentCursor = data?.pagination?.next_cursor;

            if (pool.length >= 100 || !currentCursor) break;
        } catch (e) { break; }
    }

    pool = Array.from(new Map(pool.map(item => [item.slug, item])).values());
    return pool;
}

async function fetchTwitchStreams(lang, categoryId) {
    const categoryMap = { "15": "Just Chatting", "8549": "IRL" };
    const gameName = categoryMap[categoryId] || null;
    let pool = [];
    let currentCursor = null;

    for (let i = 0; i < 15; i++) {
        const afterArg = currentCursor ? `, after: "${currentCursor}"` : "";
        const queryStr = gameName ? `
        {
          game(name: "${gameName}") { 
            streams(first: 100${afterArg}) { edges { cursor node { broadcaster { login } viewersCount game { name } language } } }
          }
        }` : `
        {
          streams(first: 30${afterArg}) { edges { cursor node { broadcaster { login } viewersCount game { name } language } } }
        }`;

        try {
            const res = await fetch("https://gql.twitch.tv/gql", {
                method: "POST", headers: { "Client-ID": TWITCH_CLIENT_ID, "Content-Type": "application/json" },
                body: JSON.stringify({ query: queryStr })
            });
            const data = await res.json();
            let edges = gameName ? data?.data?.game?.streams?.edges : data?.data?.streams?.edges;
            if (!edges || edges.length === 0) break;

            let streams = edges.map(edge => ({
                platform: "twitch",
                url: `https://www.twitch.tv/${edge.node.broadcaster.login}`,
                slug: edge.node.broadcaster.login,
                viewers: edge.node.viewersCount,
                category: edge.node.game?.name || "N/A",
                language: edge.node.language || "unknown"
            }));

            if (lang !== "all") {
                streams = streams.filter(s => (s.language || "").toLowerCase() === lang.toLowerCase());
            }

            pool = pool.concat(streams);
            currentCursor = edges[edges.length - 1]?.cursor;

            if (pool.length >= 100 || !currentCursor) break;
        } catch (e) { break; }
    }

    pool = Array.from(new Map(pool.map(item => [item.slug, item])).values());
    return pool;
}

async function fetchKickClips(lang, categoryId, clipTime = "all") {
    let pool = [];
    let currentCursor = 0;
    const timeMap = { "24h": "day", "7d": "week", "30d": "month", "all": "all" };
    const kt = timeMap[clipTime] || "all";

    for (let i = 0; i < 3; i++) {
        let url = `https://kick.com/api/v2/clips?time=${kt}&sort=view&cursor=${currentCursor}`;
        if (categoryId) url += `&category_id=${categoryId}`;

        try {
            const res = await fetch(url, { headers: { "accept": "application/json" } });
            if (!res.ok) break;
            const data = await res.json();
            const clips = data?.clips || data?.data;

            if (!clips || !Array.isArray(clips)) break;

            const formatted = clips.map(c => ({
                platform: "kick",
                url: `https://kick.com/${c.channel?.slug}/clips/${c.id}`,
                slug: c.channel?.slug || "kick",
                viewers: c.views || 0,
                category: c.category?.name || "N/A"
            }));

            pool = pool.concat(formatted);
            currentCursor += 20;

            if (pool.length >= 60 || clips.length === 0) break;
        } catch (e) { break; }
    }

    pool = Array.from(new Map(pool.map(item => [item.url, item])).values());
    return pool;
}

async function fetchTwitchClips(lang, categoryId, clipTime = "7d") {
    const categoryMap = { "15": "Just Chatting", "8549": "IRL" };
    const gameName = categoryMap[categoryId] || "Just Chatting";

    const timeMap = { "24h": "LAST_DAY", "7d": "LAST_WEEK", "30d": "LAST_MONTH", "all": "ALL_TIME" };
    const criteriaPeriod = timeMap[clipTime] || "LAST_WEEK";

    let pool = [];
    let currentCursor = null;

    for (let i = 0; i < 5; i++) {
        const afterArg = currentCursor ? `, after: "${currentCursor}"` : "";
        const queryStr = `
        {
          game(name: "${gameName}") { 
            clips(first: 100, criteria: { period: ${criteriaPeriod} }${afterArg}) { 
              edges { cursor node { slug broadcaster { login } viewCount game { name } language } } 
            }
          }
        }`;

        try {
            const res = await fetch("https://gql.twitch.tv/gql", {
                method: "POST", headers: { "Client-ID": TWITCH_CLIENT_ID, "Content-Type": "application/json" },
                body: JSON.stringify({ query: queryStr })
            });
            const data = await res.json();
            let edges = data?.data?.game?.clips?.edges;
            if (!edges || edges.length === 0) break;

            let clips = edges.map(edge => ({
                platform: "twitch",
                url: `https://clips.twitch.tv/${edge.node.slug}`,
                slug: edge.node.broadcaster.login,
                viewers: edge.node.viewCount,
                category: edge.node.game?.name || "N/A",
                language: edge.node.language || "unknown"
            }));

            if (lang !== "all") {
                clips = clips.filter(c => (c.language || "").toLowerCase() === lang.toLowerCase());
            }

            pool = pool.concat(clips);
            currentCursor = edges[edges.length - 1]?.cursor;

            if (pool.length >= 100 || !currentCursor) break;
        } catch (e) { break; }
    }

    pool = Array.from(new Map(pool.map(item => [item.url, item])).values());
    return pool;
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    async function fetchAll(query) {
        let pool = [];
        const { contentType, platform, lang, category, clipTime } = query;
        if (contentType === "clips") {
            if (platform === "kick") {
                pool = await fetchKickClips(lang, category, clipTime);
            } else if (platform === "twitch") {
                pool = await fetchTwitchClips(lang, category, clipTime);
            } else {
                const [kickPool, twitchPool] = await Promise.all([
                    fetchKickClips(lang, category, clipTime),
                    fetchTwitchClips(lang, category, clipTime)
                ]);
                pool = [...kickPool, ...twitchPool].sort((a, b) => b.viewers - a.viewers);
            }
        } else {
            if (platform === "kick") {
                pool = await fetchKickStreams(lang, category);
            } else if (platform === "twitch") {
                pool = await fetchTwitchStreams(lang, category);
            } else {
                const [kickPool, twitchPool] = await Promise.all([
                    fetchKickStreams(lang, category),
                    fetchTwitchStreams(lang, category)
                ]);
                pool = [...kickPool, ...twitchPool].sort((a, b) => b.viewers - a.viewers);
            }
        }
        streamPool = pool;
        chrome.storage.local.set({ streamPool });
        return streamPool;
    }

    if (request.action === "getStreams") {
        currentQuery = request;
        chrome.storage.local.set({ currentQuery });
        fetchAll(currentQuery).then(pool => {
            sendResponse({ pool });
        });
        return true;
    }

    if (request.action === "getNextRandom") {
        (async () => {
            if (streamPool.length === 0 || !currentQuery) {
                const res = await chrome.storage.local.get(['streamPool', 'currentQuery']);
                if (res.streamPool?.length > 0) streamPool = res.streamPool;
                if (res.currentQuery) currentQuery = res.currentQuery;
            }

            if (streamPool.length === 0 && currentQuery) {
                await fetchAll(currentQuery);
            }

            if (streamPool.length === 0) {
                sendResponse({ url: null, error: "empty_pool" });
            } else {
                const randomIndex = Math.floor(Math.random() * streamPool.length);
                const selected = streamPool.splice(randomIndex, 1)[0];
                chrome.storage.local.set({ streamPool });
                sendResponse({ url: selected.url });
            }
        })();
        return true;
    }
});