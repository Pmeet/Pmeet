/** Plain-language explanations of every metric shown in the UI. */
export const glossary: Record<string, string> = {
  price: "The latest traded price of one share on the NSE.",
  changePct: "How much the price moved today, as a percentage of yesterday's close.",
  volume: "How many shares changed hands today. Higher volume means easier buying and selling.",
  pe: "Price-to-earnings ratio: how many rupees you pay for ₹1 of the company's annual profit. Lower can mean cheaper, but compare within the same sector.",
  yearHigh: "The highest price this stock traded at over the last 52 weeks.",
  yearLow: "The lowest price this stock traded at over the last 52 weeks.",
  capBucket: "Company size by market value. SEBI defines the top 100 companies as large cap, 101–250 as mid cap, and the rest as small cap. Bigger is usually steadier; smaller can grow (or fall) faster.",
  sector: "The industry the company operates in, as classified by NSE.",
  nav: "Net Asset Value: the price of one unit of the fund. You buy and sell at NAV, so a 'high' NAV is not expensive — what matters is how it grows.",
  aumCr: "Assets Under Management in ₹ crore: the total money investors have in the scheme. Very small funds can be riskier to operate; very large funds can find it harder to beat the market.",
  returns1y: "How much the fund's NAV grew over the last 1 year.",
  returns3y: "Average yearly growth over the last 3 years (CAGR). Smooths out one-off good or bad years.",
  returns5y: "Average yearly growth over the last 5 years (CAGR). A better view of long-term consistency.",
  risk: "The SEBI riskometer label. It reflects what the fund invests in — equity funds are typically 'Very High', liquid funds 'Low'. Match it to how long you can stay invested.",
  category: "The SEBI scheme category (Equity, Debt, Hybrid, etc.). Funds are only comparable within the same category.",
  launchDate: "When the scheme started. Older funds have longer track records to judge.",
};
