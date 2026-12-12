export const SITE = {
	name: "工作台",
	tagline: "记录 · 排程 · 收藏",
	description: "个人工作台：日志、待办与书签，数据存在 Cloudflare D1。",
};

/** 侧边栏与移动端底部导航 */
export const NAV_ITEMS = [
	{ href: "/", label: "概览", icon: "home" },
	{ href: "/journal", label: "日志", icon: "book" },
	{ href: "/todos", label: "待办", icon: "check" },
	{ href: "/bookmarks", label: "书签", icon: "bookmark" },
	{ href: "/settings", label: "设置", icon: "settings" },
] as const;
