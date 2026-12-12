type Runtime = import("@astrojs/cloudflare").Runtime<Env>;

declare namespace App {
	interface Locals extends Runtime {
		/** 中间件注入：当前登录用户，未登录为 null */
		user: import("./lib/auth").SessionUser | null;
		/** 中间件注入：D1 数据库 */
		db: D1Database;
	}
}
