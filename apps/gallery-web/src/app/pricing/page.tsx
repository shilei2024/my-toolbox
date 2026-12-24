import type { Metadata } from "next";
import Link from "next/link";
import { CheckoutButton } from "@/components/billing-actions";
import type { BillingPlan, BillingSummary } from "@/lib/billing-types";
import { getBillingSummary } from "@/server/billing-client";
import { GalleryClientError } from "@/server/gallery-client";
import { resolveViewerFromRequest } from "@/server/viewer";
import { loginUrl } from "@/server/auth-links";

export const metadata: Metadata = { title: "会员与积分", description: "选择适合你的 Mavis 创作额度与会员方案。" };
export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const viewer = await resolveViewerFromRequest();
  let summary: BillingSummary = { plans: [freeFallback], ledger: [] };
  let unavailable = false;
  try { summary = await getBillingSummary(viewer); } catch (error) { unavailable = error instanceof GalleryClientError; }
  const paidPlans = summary.plans.filter((plan) => plan.kind !== "free");
  return <main className="page-shell pricing-page">
    <section className="pricing-hero">
      <div><p className="eyebrow"><span className="eyebrow-dot" />Membership & credits</p><h1>会员与积分</h1><p>生成任务提交后预占积分，成功后结算，失败后释放。可用方案和价格以当前页面为准。</p></div>
      <Link className="button" href="/billing">查看积分与账单</Link>
    </section>
    {unavailable ? <section className="billing-notice"><strong>方案暂时无法读取</strong><p>现有作品与画廊不受影响，请稍后再查看。</p></section> : null}
    <section className="plan-grid" aria-label="会员方案">
      {summary.plans.map((plan, index) => <PlanCard key={plan.id} plan={plan} authenticated={viewer.role !== "guest"} featured={index === 1 && plan.kind !== "free"} />)}
      {paidPlans.length === 0 ? <article className="plan-card plan-coming"><h2>暂无付费方案</h2><p className="plan-description">请稍后再来查看，或返回创作台查看可用模型。</p><Link href="/create" className="button">返回创作台</Link></article> : null}
    </section>

  </main>;
}

function PlanCard({ plan, authenticated, featured }: { plan: BillingPlan; authenticated: boolean; featured: boolean }) {
  const price = plan.kind === "free" ? "免费" : formatMoney(plan.amountMinor, plan.currency);
  const features = entitlementLines(plan);
  return <article className={`plan-card${featured ? " featured" : ""}`}>
    <p className="plan-kicker">{plan.kind === "free" ? "Start here" : plan.kind === "subscription" ? "For regular creation" : "Top up anytime"}</p>
    <h2>{plan.displayName}</h2><p className="plan-description">{plan.description}</p>
    <p className="plan-price"><strong>{price}</strong>{plan.billingInterval ? <span>/{plan.billingInterval === "month" ? "月" : "年"}</span> : null}</p>
    <ul>{features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
    {plan.kind === "free" ? <Link className="button billing-button" href="/gallery">浏览画廊</Link> : authenticated ? <CheckoutButton planSlug={plan.slug} /> : loginUrl("/pricing") ? <Link className="button primary billing-button" href={loginUrl("/pricing")!}>登录后选择</Link> : <p className="plan-login-note">请先在工具站登录账号</p>}
  </article>;
}
function entitlementLines(plan: BillingPlan): string[] {
  const result = plan.creditAmount !== "0.0000" && plan.creditAmount !== "0" ? [`${trimDecimal(plan.creditAmount)} 积分`] : ["公开画廊与基础功能"];
  if (plan.entitlements.private_generation === true) result.push("私密生成");
  if (plan.entitlements.priority_queue === true) result.push("优先队列");
  return result;
}
function formatMoney(amountMinor: string, currency: string): string { return new Intl.NumberFormat("zh-CN", { style: "currency", currency }).format(Number(amountMinor) / 100); }
function trimDecimal(value: string): string { return value.replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1"); }
const freeFallback: BillingPlan = { id: "free", slug: "free", displayName: "Free", description: "适合体验公开画廊与基础创作流程。", kind: "free", currency: "USD", amountMinor: "0", creditAmount: "0", entitlements: {} };
