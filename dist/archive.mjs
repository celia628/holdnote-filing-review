import {facts,report} from './review.mjs';
export const periods={
 '2026':{...report,facts},
 '2025':{...report,asOf:'2025-08-23',period:'2025 年上半年',previous:'2024 年上半年',url:'https://static.cninfo.com.cn/finalpage/2025-08-23/1224560447.PDF',facts:{
 revenue:{...facts.revenue,current:1779405283.66,prior:1389443967.18},
 profit:{...facts.profit,current:501859087.71,prior:362892634.66},
 cash:{...facts.cash,current:1140990958.59,prior:304316414.49}
 }}};
