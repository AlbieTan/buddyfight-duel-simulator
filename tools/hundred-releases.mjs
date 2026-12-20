/* English Hundred product boundaries; printed deck codes differ from TCGplayer group aliases. */
export const releases=[
 {code:'H-SD01',name:'Crimson Fist',group:1725,alias:'H-TD01',count:17,date:'2015-04-24',kind:'deck'},
 {code:'H-SD02',name:'Radiant Force',group:1724,alias:'H-TD02',count:17,date:'2015-04-24',kind:'deck'},
 {code:'H-BT01',name:'Neo Enforcer ver.E',group:1723,count:116,date:'2015-05-01'},
 {code:'H-EB01',name:'Miracle Impack!',group:1722,count:61,stars:5,date:'2015-06-12'},
 {code:'H-TD01',name:'Dragonic Star',group:1721,alias:'H-TD03',count:18,date:'2015-07-10',kind:'deck'},
 {code:'H-TD02',name:'Malicious Demons',group:1720,alias:'H-TD04',count:17,date:'2015-07-10',kind:'deck'},
 {code:'H-BT02',name:'Galaxy Burst',group:1719,count:122,date:'2015-07-17'},
 {code:'H-EB02',name:'Shadow VS Hero',group:1718,count:64,stars:5,date:'2015-08-14'},
 {code:'H-EB03',name:'Lord of Hundred Thunders',group:1717,count:61,stars:5,date:'2015-09-25'},
 {code:'H-BT03',name:'Assault of the Omni Lords',group:1716,count:135,date:'2015-10-16'},
 {code:'H-EB04',name:'Buddy Allstars+',group:1715,count:103,stars:5,date:'2015-12-18'},
 {code:'H-BT04',name:'Mikado Evolution',group:1714,count:122,date:'2016-01-22'},
 {code:'H-PP01',name:'Terror of the Inverse Omni Lords',group:1727,count:77,date:'2016-02-26'}
];
export const source='https://en.fc-buddyfight.com/products/past-seasons/';
export const cardId=no=>no.toLowerCase().replace(/[^a-z0-9★☆]/g,'').replace(/en$/,'').replace(/★/g,'s').replace(/☆/g,'o');
