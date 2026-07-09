/**
 * Regenerates data/seed/*.json from the compact tables below.
 * Seed data is ILLUSTRATIVE SAMPLE DATA (realistic shapes, not live quotes)
 * so the app works with zero configuration; a real refresh replaces it.
 *
 *   node scripts/generate-seed.mjs
 */
import { mkdirSync, writeFileSync } from "fs";
import path from "path";

const NOW = "2026-07-08T12:30:00.000Z";
const NAV_DATE = "2026-07-08";

// symbol, name, sector, cap, indices, price, chg%, volume(L), pe, 52wH, 52wL
const STOCKS = [
  ["RELIANCE", "Reliance Industries Ltd", "Oil Gas & Consumable Fuels", "large", ["NIFTY 50"], 3125.4, 0.62, 62.1, 27.8, 3310.0, 2540.2],
  ["TCS", "Tata Consultancy Services Ltd", "Information Technology", "large", ["NIFTY 50"], 4210.9, -0.35, 18.4, 30.2, 4585.0, 3591.5],
  ["HDFCBANK", "HDFC Bank Ltd", "Financial Services", "large", ["NIFTY 50"], 1745.2, 0.88, 95.3, 19.4, 1880.0, 1426.8],
  ["ICICIBANK", "ICICI Bank Ltd", "Financial Services", "large", ["NIFTY 50"], 1288.6, 1.12, 74.2, 18.9, 1362.0, 1051.0],
  ["INFY", "Infosys Ltd", "Information Technology", "large", ["NIFTY 50"], 1712.3, -0.58, 41.7, 26.1, 2006.5, 1358.4],
  ["BHARTIARTL", "Bharti Airtel Ltd", "Telecommunication", "large", ["NIFTY 50"], 1620.5, 0.41, 33.9, 71.2, 1779.0, 1219.1],
  ["SBIN", "State Bank of India", "Financial Services", "large", ["NIFTY 50"], 872.4, 1.35, 128.6, 10.7, 912.0, 680.1],
  ["ITC", "ITC Ltd", "Fast Moving Consumer Goods", "large", ["NIFTY 50"], 468.9, 0.15, 88.5, 27.3, 528.5, 399.3],
  ["HINDUNILVR", "Hindustan Unilever Ltd", "Fast Moving Consumer Goods", "large", ["NIFTY 50"], 2698.1, -0.22, 12.4, 61.5, 3035.0, 2172.0],
  ["LT", "Larsen & Toubro Ltd", "Construction", "large", ["NIFTY 50"], 3845.7, 0.94, 15.8, 37.9, 3963.0, 3175.0],
  ["BAJFINANCE", "Bajaj Finance Ltd", "Financial Services", "large", ["NIFTY 50"], 7480.3, 1.65, 8.9, 33.6, 7830.0, 6187.8],
  ["MARUTI", "Maruti Suzuki India Ltd", "Automobile and Auto Components", "large", ["NIFTY 50"], 13120.0, 0.48, 3.2, 30.8, 13680.0, 10725.0],
  ["SUNPHARMA", "Sun Pharmaceutical Industries Ltd", "Healthcare", "large", ["NIFTY 50"], 1789.6, -0.74, 19.1, 38.2, 1960.4, 1435.0],
  ["KOTAKBANK", "Kotak Mahindra Bank Ltd", "Financial Services", "large", ["NIFTY 50"], 1975.8, 0.29, 22.6, 21.5, 2064.0, 1631.0],
  ["TITAN", "Titan Company Ltd", "Consumer Durables", "large", ["NIFTY 50"], 3510.2, -1.05, 9.7, 89.4, 3887.0, 2925.0],
  ["TATAMOTORS", "Tata Motors Ltd", "Automobile and Auto Components", "large", ["NIFTY 50"], 985.4, 2.18, 148.3, 8.9, 1179.0, 718.6],
  ["AXISBANK", "Axis Bank Ltd", "Financial Services", "large", ["NIFTY 50"], 1198.7, 0.76, 58.4, 13.8, 1339.6, 995.7],
  ["NTPC", "NTPC Ltd", "Power", "large", ["NIFTY 50"], 398.2, 0.53, 102.7, 17.4, 448.4, 292.8],
  ["ONGC", "Oil & Natural Gas Corporation Ltd", "Oil Gas & Consumable Fuels", "large", ["NIFTY 50"], 268.5, -0.31, 96.2, 8.1, 345.0, 225.1],
  ["WIPRO", "Wipro Ltd", "Information Technology", "large", ["NIFTY 50"], 512.6, -0.89, 54.8, 24.7, 620.0, 425.0],
  ["HCLTECH", "HCL Technologies Ltd", "Information Technology", "large", ["NIFTY 50"], 1698.4, 0.12, 21.3, 27.5, 2012.2, 1302.0],
  ["POWERGRID", "Power Grid Corporation of India Ltd", "Power", "large", ["NIFTY 50"], 328.9, 0.67, 87.4, 18.6, 366.2, 274.5],
  ["ULTRACEMCO", "UltraTech Cement Ltd", "Construction Materials", "large", ["NIFTY 50"], 11890.5, 0.83, 1.8, 52.3, 12338.0, 9250.0],
  ["ASIANPAINT", "Asian Paints Ltd", "Consumer Durables", "large", ["NIFTY 50"], 2385.1, -0.46, 11.2, 54.8, 3086.0, 2124.8],
  ["JSWSTEEL", "JSW Steel Ltd", "Metals & Mining", "large", ["NIFTY 50"], 985.3, 1.24, 28.6, 32.1, 1049.0, 823.8],
  ["TATASTEEL", "Tata Steel Ltd", "Metals & Mining", "large", ["NIFTY 50"], 158.7, 1.87, 412.5, 51.4, 184.6, 122.6],
  ["COALINDIA", "Coal India Ltd", "Oil Gas & Consumable Fuels", "large", ["NIFTY 50"], 412.8, -0.18, 76.9, 7.2, 543.6, 349.2],
  ["NESTLEIND", "Nestle India Ltd", "Fast Moving Consumer Goods", "large", ["NIFTY 50"], 2465.3, 0.09, 4.6, 74.1, 2778.0, 2110.0],
  ["ADANIPORTS", "Adani Ports and Special Economic Zone Ltd", "Services", "large", ["NIFTY 50"], 1385.9, 1.42, 31.7, 27.9, 1621.4, 995.7],
  ["DRREDDY", "Dr. Reddy's Laboratories Ltd", "Healthcare", "large", ["NIFTY 50"], 1345.6, -0.62, 14.9, 19.3, 1420.1, 1092.0],
  ["TRENT", "Trent Ltd", "Consumer Services", "large", ["NIFTY NEXT 50"], 6120.7, 2.35, 7.8, 102.6, 8345.0, 4488.0],
  ["DMART", "Avenue Supermarts Ltd", "Consumer Services", "large", ["NIFTY NEXT 50"], 4385.2, 0.57, 2.9, 98.3, 5484.9, 3399.0],
  ["ZOMATO", "Eternal Ltd", "Consumer Services", "large", ["NIFTY NEXT 50"], 268.4, 3.12, 385.6, 312.5, 304.7, 146.3],
  ["PERSISTENT", "Persistent Systems Ltd", "Information Technology", "mid", ["NIFTY MIDCAP 50"], 5480.6, 1.08, 4.2, 58.7, 6788.9, 4148.7],
  ["FEDERALBNK", "The Federal Bank Ltd", "Financial Services", "mid", ["NIFTY MIDCAP 50"], 218.4, 0.92, 145.2, 12.3, 232.9, 171.0],
  ["VOLTAS", "Voltas Ltd", "Consumer Durables", "mid", ["NIFTY MIDCAP 50"], 1485.3, -1.28, 12.6, 63.2, 1946.0, 1135.5],
  ["CUMMINSIND", "Cummins India Ltd", "Capital Goods", "mid", ["NIFTY MIDCAP 50"], 3320.8, 0.74, 3.8, 46.9, 3773.0, 2580.0],
  ["AUROPHARMA", "Aurobindo Pharma Ltd", "Healthcare", "mid", ["NIFTY MIDCAP 50"], 1245.7, -0.41, 16.4, 20.1, 1592.0, 1004.1],
  ["ASHOKLEY", "Ashok Leyland Ltd", "Capital Goods", "mid", ["NIFTY MIDCAP 50"], 245.6, 1.53, 187.9, 24.6, 264.7, 157.6],
  ["KFINTECH", "KFin Technologies Ltd", "Financial Services", "small", ["NIFTY SMLCAP 50"], 1185.4, 2.04, 8.7, 55.2, 1640.0, 825.0],
  ["RADICO", "Radico Khaitan Ltd", "Fast Moving Consumer Goods", "small", ["NIFTY SMLCAP 50"], 2385.6, 0.86, 3.4, 92.8, 2637.0, 1517.2],
  ["CAMS", "Computer Age Management Services Ltd", "Financial Services", "small", ["NIFTY SMLCAP 50"], 4120.3, -0.53, 2.1, 47.3, 5367.0, 3029.0],
];

// code, name, amc, category, sub, aumCr, nav, r1, r3, r5, risk, launch
const FUNDS = [
  ["120465", "Axis Bluechip Fund - Direct Plan - Growth", "Axis Mutual Fund", "Equity", "Large Cap Fund", 33420, 62.85, 14.2, 12.8, 13.6, "Very High", "2013-01-01"],
  ["119598", "SBI Bluechip Fund - Direct Plan - Growth", "SBI Mutual Fund", "Equity", "Large Cap Fund", 49875, 94.12, 15.8, 14.9, 15.2, "Very High", "2013-01-01"],
  ["118825", "ICICI Prudential Bluechip Fund - Direct Plan - Growth", "ICICI Prudential Mutual Fund", "Equity", "Large Cap Fund", 63140, 112.36, 17.1, 16.4, 16.8, "Very High", "2013-01-01"],
  ["119250", "Mirae Asset Large Cap Fund - Direct Plan - Growth", "Mirae Asset Mutual Fund", "Equity", "Large Cap Fund", 38960, 118.44, 13.9, 12.6, 14.1, "Very High", "2013-01-01"],
  ["122639", "Parag Parikh Flexi Cap Fund - Direct Plan - Growth", "PPFAS Mutual Fund", "Equity", "Flexi Cap Fund", 88450, 92.71, 19.4, 17.8, 19.6, "Very High", "2013-05-24"],
  ["120843", "HDFC Flexi Cap Fund - Direct Plan - Growth", "HDFC Mutual Fund", "Equity", "Flexi Cap Fund", 66890, 2085.34, 21.6, 20.2, 18.9, "Very High", "2013-01-01"],
  ["118955", "Kotak Flexicap Fund - Direct Plan - Growth", "Kotak Mahindra Mutual Fund", "Equity", "Flexi Cap Fund", 51230, 88.96, 16.2, 14.7, 15.4, "Very High", "2013-01-01"],
  ["127042", "Axis Midcap Fund - Direct Plan - Growth", "Axis Mutual Fund", "Equity", "Mid Cap Fund", 30185, 118.62, 18.7, 16.9, 18.2, "Very High", "2013-01-01"],
  ["118989", "HDFC Mid-Cap Opportunities Fund - Direct Plan - Growth", "HDFC Mutual Fund", "Equity", "Mid Cap Fund", 77490, 198.45, 24.3, 23.6, 22.1, "Very High", "2013-01-01"],
  ["119775", "Kotak Emerging Equity Fund - Direct Plan - Growth", "Kotak Mahindra Mutual Fund", "Equity", "Mid Cap Fund", 52370, 138.29, 21.9, 20.4, 20.8, "Very High", "2013-01-01"],
  ["125497", "Nippon India Small Cap Fund - Direct Plan - Growth", "Nippon India Mutual Fund", "Equity", "Small Cap Fund", 62310, 189.73, 26.8, 27.3, 26.4, "Very High", "2013-01-01"],
  ["118778", "SBI Small Cap Fund - Direct Plan - Growth", "SBI Mutual Fund", "Equity", "Small Cap Fund", 34125, 198.86, 22.4, 21.7, 23.9, "Very High", "2013-01-01"],
  ["120847", "Axis Small Cap Fund - Direct Plan - Growth", "Axis Mutual Fund", "Equity", "Small Cap Fund", 24680, 112.58, 19.8, 18.6, 21.7, "Very High", "2013-11-11"],
  ["120503", "Quant ELSS Tax Saver Fund - Direct Plan - Growth", "Quant Mutual Fund", "Equity", "ELSS", 11240, 412.36, 15.6, 22.8, 27.4, "Very High", "2013-01-01"],
  ["119242", "Mirae Asset ELSS Tax Saver Fund - Direct Plan - Growth", "Mirae Asset Mutual Fund", "Equity", "ELSS", 26310, 52.18, 16.9, 15.8, 17.6, "Very High", "2015-12-28"],
  ["120716", "UTI Nifty 50 Index Fund - Direct Plan - Growth", "UTI Mutual Fund", "Other", "Index Funds", 21870, 172.94, 12.8, 12.1, 13.9, "Very High", "2013-01-01"],
  ["149288", "HDFC Index Fund - Nifty 50 Plan - Direct Plan", "HDFC Mutual Fund", "Other", "Index Funds", 18540, 232.17, 12.7, 12.0, 13.8, "Very High", "2013-01-01"],
  ["148703", "Navi Nifty 50 Index Fund - Direct Plan - Growth", "Navi Mutual Fund", "Other", "Index Funds", 3260, 16.84, 12.6, 11.9, null, "Very High", "2021-07-14"],
  ["119091", "HDFC Balanced Advantage Fund - Direct Plan - Growth", "HDFC Mutual Fund", "Hybrid", "Balanced Advantage", 96470, 528.63, 16.4, 18.2, 17.3, "Very High", "2013-01-01"],
  ["120674", "ICICI Prudential Equity & Debt Fund - Direct Plan - Growth", "ICICI Prudential Mutual Fund", "Hybrid", "Aggressive Hybrid Fund", 42360, 398.15, 15.7, 16.8, 17.9, "Very High", "2013-01-01"],
  ["118765", "SBI Equity Hybrid Fund - Direct Plan - Growth", "SBI Mutual Fund", "Hybrid", "Aggressive Hybrid Fund", 74850, 298.42, 12.4, 11.8, 13.2, "Very High", "2013-01-01"],
  ["119795", "Kotak Equity Arbitrage Fund - Direct Plan - Growth", "Kotak Mahindra Mutual Fund", "Hybrid", "Arbitrage Fund", 54620, 38.94, 7.4, 6.9, 6.4, "Low", "2013-01-01"],
  ["118701", "HDFC Liquid Fund - Direct Plan - Growth", "HDFC Mutual Fund", "Debt", "Liquid Fund", 68140, 5124.87, 7.1, 6.6, 5.9, "Low to Moderate", "2013-01-01"],
  ["119568", "SBI Liquid Fund - Direct Plan - Growth", "SBI Mutual Fund", "Debt", "Liquid Fund", 72890, 4082.35, 7.0, 6.5, 5.8, "Low to Moderate", "2013-01-01"],
  ["119523", "ICICI Prudential Corporate Bond Fund - Direct Plan - Growth", "ICICI Prudential Mutual Fund", "Debt", "Corporate Bond Fund", 28470, 29.86, 8.2, 7.4, 7.1, "Moderate", "2013-01-01"],
  ["118942", "HDFC Short Term Debt Fund - Direct Plan - Growth", "HDFC Mutual Fund", "Debt", "Short Duration Fund", 14980, 31.42, 8.0, 7.2, 7.0, "Moderate", "2013-01-01"],
  ["120437", "SBI Magnum Gilt Fund - Direct Plan - Growth", "SBI Mutual Fund", "Debt", "Gilt Fund", 10870, 68.29, 9.1, 8.3, 7.8, "Moderate", "2013-01-01"],
  ["145552", "Nippon India Nifty Smallcap 250 Index Fund - Direct Plan - Growth", "Nippon India Mutual Fund", "Other", "Index Funds", 1980, 34.16, 18.9, 19.7, null, "Very High", "2020-10-16"],
  ["148381", "ICICI Prudential Silver ETF FoF - Direct Plan - Growth", "ICICI Prudential Mutual Fund", "Other", "FoF Domestic", 1240, 18.42, 21.3, 14.6, null, "Very High", "2022-02-05"],
  ["101305", "HDFC Gold Fund - Direct Plan - Growth", "HDFC Mutual Fund", "Other", "FoF Domestic", 3140, 28.96, 24.7, 18.4, 15.8, "High", "2013-01-01"],
];

const stocks = STOCKS.map(
  ([symbol, name, sector, capBucket, indices, price, changePct, volumeL, pe, yearHigh, yearLow]) => ({
    symbol, name, sector, capBucket, indices,
    price, changePct,
    volume: Math.round(volumeL * 100000),
    pe, yearHigh, yearLow,
    lastUpdated: NOW,
  })
);

const funds = FUNDS.map(
  ([schemeCode, schemeName, amc, category, subCategory, aumCr, nav, returns1y, returns3y, returns5y, risk, launchDate]) => ({
    schemeCode, schemeName, amc, category, subCategory,
    aumCr, nav, navDate: NAV_DATE,
    returns1y, returns3y, returns5y,
    risk, launchDate,
    lastUpdated: NOW,
  })
);

const outDir = path.join(process.cwd(), "data", "seed");
mkdirSync(outDir, { recursive: true });
writeFileSync(path.join(outDir, "stocks.json"), JSON.stringify(stocks, null, 2));
writeFileSync(path.join(outDir, "funds.json"), JSON.stringify(funds, null, 2));
console.log(`Wrote ${stocks.length} stocks and ${funds.length} funds to ${outDir}`);
