import {CatmullRomCurve3, Vector3} from 'three';

const y=20.865;
export const home=[-7.35,-19.55];
export const stops=[
  {name:'North Row', curb:[-59,-49.6], drop:[-59,-52.73], wall:[0,-1]},
  {name:'West Avenue', curb:[-99.8,-8], drop:[-104.55,-8], wall:[-1,0]},
  {name:'South Row', curb:[-53,44.8], drop:[-53,41.22], wall:[0,-1]},
  {name:'Juniper Steps', curb:[1,83], drop:[7.55,84], wall:[1,0]},
  {name:'East Row', curb:[74,53.9], drop:[74,57.55], wall:[0,1]},
  {name:'Glassworks', curb:[94,-17], drop:[98.55,-17], wall:[1,0]},
  {name:'Fenced Service Lot', curb:[1,-8.5], drop:[23.65,-8.55], wall:[1,0]},
];

export const journalist={name:'17 North Row',curb:[-24,-48],drop:[-24,-52.25],wall:[0,-1]};

// Asphalt centerlines, with curbside stops kept inside the driving lane.
const legs=[
  [home,[-7.35,-33],[-8.1,-39],[-13.5,-44.6],[-23,-47.8],[-41,-49.6],stops[0].curb],
  [stops[0].curb,[-77,-49.6],[-90,-48],[-98,-39],[-99.8,-25],stops[1].curb],
  [stops[1].curb,[-99.8,14],[-99.5,31],[-92,43],[-76,44.8],stops[2].curb],
  [stops[2].curb,[-32,46.5],[-15,48.5],[-7,51],[-3,56],[-2,66],[-1,76],stops[3].curb],
  [stops[3].curb,[1,87],[.3,89],[-2,89.9],[-4.6,88.1],[-5.1,84.5],[-4.6,76],[-2,63],[-1,54.3],[3,51],[10,50],[25,50],[49,52.1],stops[4].curb],
  [stops[4].curb,[81,52.0],[89,48.5],[94,35.5],[94,12],stops[5].curb],
  [stops[5].curb,[94,-30],[90,-41],[79,-47],[53,-47],[27,-47],[12,-46],[1,-43],[-2,-35],[-3,-24],[-2.9,-16],[-2,-12],[-.5,-9.7],stops[6].curb],
  [stops[6].curb,[1,0],[-2,3],[-4,-1],[-4.3,-9],[-3.8,-13],[-5.5,-17],home],
  [home,[-7.35,-33],[-8.1,-39],[-13.5,-44.6],[-21,-47.45],journalist.curb],
];
export const routes=legs.map(points=>new CatmullRomCurve3(points.map(([x,z])=>new Vector3(x,y,z)),false,'centripetal'));
