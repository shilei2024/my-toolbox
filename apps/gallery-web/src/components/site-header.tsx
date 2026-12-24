"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { publicAdminConsoleUrl } from "@/lib/admin-links";

interface SessionView {
  readonly role: "guest" | "user" | "admin";
  readonly userId?: number;
  readonly email?: string;
  readonly nickname?: string;
}

interface SiteHeaderProps {
  readonly mainSiteUrl?: string;
}

const navigation = [
  ["/create", "AI 作图", "M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"],
  ["/gallery", "作品画廊", "M3 4h18v16H3z M3 16l5-5 5 5 3-3 5 5 M15 8h1"],
  ["/tasks", "任务中心", "M5 4h14v16H5z M9 9h6 M9 14h6"],
  ["/my-images", "我的作品", "M3 6h7l2 2h9v11H3z"],
  ["/favorites", "我的收藏", "M6 3h12v18l-6-4-6 4z"],
  ["/billing", "积分与账单", "M3 5h18v14H3z M3 10h18 M7 15h3"],
  ["/pricing", "会员", "M3 6l5 5 4-7 4 7 5-5-2 13H5z"],
] as const;

function Icon({ path }: { path: string }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>;
}

const themeKey = "mavis-ui-v2-theme";
const railKey = "mavis-ui-v2-sidebar";
function save(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* Current page only. */ }
}

export function SiteHeaderGate({ mainSiteUrl }: SiteHeaderProps) {
  const pathname = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);
  const [theme, setTheme] = useState("system");
  const [rail, setRail] = useState("auto");
  const [compact, setCompact] = useState(false);
  const collapsed = rail === "collapsed" || (rail === "auto" && compact);

  useLayoutEffect(() => {
    const narrow = matchMedia("(max-width: 1260px)");
    const mobile = matchMedia("(max-width: 880px)");
    const resize = () => {
      setCompact(narrow.matches);
      if (!mobile.matches) drawer.current?.close();
    };
    const read = () => {
      try {
        const stored = localStorage.getItem(themeKey);
        const legacy = localStorage.getItem("my-toolbox-theme");
        setTheme(stored && ["light", "dark", "system"].includes(stored) ? stored :
          legacy === "obsidian" ? "dark" : legacy === "github" || legacy === "bright" ? "light" : "system");
        const side = localStorage.getItem(railKey);
        setRail(side === "collapsed" || side === "expanded" ? side : "auto");
      } catch { /* System defaults. */ }
    };
    read();
    resize();
    delete document.documentElement.dataset.initialTheme;
    delete document.documentElement.dataset.initialRail;
    window.addEventListener("storage", read);
    narrow.addEventListener("change", resize);
    mobile.addEventListener("change", resize);
    return () => {
      window.removeEventListener("storage", read);
      narrow.removeEventListener("change", resize);
      mobile.removeEventListener("change", resize);
    };
  }, []);
  const [session, setSession] = useState<SessionView>();

  useEffect(() => {
    let active = true;
    fetch("/api/me/session", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return undefined;
        const body = await response.json() as SessionView;
        return body?.role === "guest" || body?.role === "user" || body?.role === "admin" ? body : undefined;
      })
      .then((value) => { if (active) setSession(value); })
      .catch(() => { if (active) setSession(undefined); });
    return () => { active = false; };
  }, []);

  const authenticated = session !== undefined && session.role !== "guest";
  const returnTo = pathname || "/gallery";
  const adminUrl = session?.role === "admin" ? publicAdminConsoleUrl() : undefined;
  const links = <>
    <a className="mv-brand" href={mainSiteUrl || "/gallery"} aria-label="MAVIS AI TOOLBOX">
      <Image src="/brand/mavis-mark.svg" alt="" width={34} height={34} loading="eager" />
      <span>MAVIS <small>AI TOOLBOX</small></span>
    </a>
    {mainSiteUrl && <a href={mainSiteUrl} title="返回工作台"><Icon path="M3 11l9-8 9 8 M5 10v11h14V10 M10 21v-7h4v7"/><span>工作台</span></a>}
    {navigation.map(([href, name, path]) => <Link key={href} href={href} title={name} aria-label={name} aria-current={isActive(returnTo, href) ? "page" : undefined}>
      <Icon path={path}/><span>{name}</span>
    </Link>)}
    {adminUrl && <a href={adminUrl} title="统一后台"><Icon path="M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z"/><span>统一后台</span></a>}
    {session && <Link className="mv-user" href={authenticated ? "/billing" : `/login?next=${encodeURIComponent(returnTo)}`} title={authenticated ? "我的账号" : "登录"}>
      <Icon path="M8 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0 M4 21v-2a8 6 0 0 1 16 0v2"/>
      <span>{authenticated ? session.nickname || session.email || "我的账号" : "登录"}</span>
    </Link>}
  </>;

  return <header className="mv-header" data-theme={theme} data-rail={rail}>
    <button type="button" className="mv-skip" onClick={() => {
      const content = document.querySelector("main");
      if (content) { content.tabIndex = -1; content.focus(); }
    }}>跳到主要内容</button>
    <nav className="mv-links mv-rail" id="mv-rail" aria-label="主导航">{links}</nav>
    <button className="mv-collapse" aria-controls="mv-rail" aria-expanded={!collapsed} aria-label={collapsed ? "展开导航" : "折叠导航"} onClick={() => {
      const value = collapsed ? "expanded" : "collapsed";
      setRail(value);
      save(railKey, value);
    }}><Icon path="M3 4h18v16H3z M9 4v16"/></button>
    <button className="mv-open" aria-label="打开导航菜单" onClick={() => drawer.current?.showModal()}><Icon path="M3 6h18 M3 12h18 M3 18h18"/></button>
    <dialog ref={drawer} aria-label="移动导航" onClick={(event) => {
      if (event.target === event.currentTarget || (event.target as Element).closest("a")) drawer.current?.close();
    }}>
      <button aria-label="关闭导航菜单" onClick={() => drawer.current?.close()}>×</button>
      <nav className="mv-links">{links}</nav>
    </dialog>
    <a className="mv-mobile-logo" aria-label="MAVIS AI TOOLBOX" href={mainSiteUrl || "/gallery"}>
      <Image src="/brand/mavis-mark.svg" alt="" width={28} height={28} />
    </a>
    <strong>{navigation.find(([href]) => isActive(returnTo, href))?.[1] || "MAVIS"}</strong>
    <select aria-label="外观" value={theme} onChange={(event) => {
      setTheme(event.target.value);
      save(themeKey, event.target.value);
    }}>
      <option value="system">跟随系统</option><option value="light">浅色</option><option value="dark">深色</option>
    </select>
    {returnTo === "/create" ? <Link className="button" href="/tasks">任务中心</Link> : <Link className="button primary" href="/create">开始创作</Link>}
  </header>;
}

function isActive(pathname: string, href: string): boolean {
  return href === "/gallery" ? pathname === href || pathname.startsWith("/gallery/") : pathname === href || pathname.startsWith(`${href}/`);
}
