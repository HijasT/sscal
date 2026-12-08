import { calculateIncentive, type CalculationResult } from './utils'
import type { IncentiveEngineChoice } from './enginePreferences'
import { toFils } from './filsReconciliation'

export type IndividualEngineResult = CalculationResult & { dubaiItBonus: number }
export function calculateIndividualEngine(input: {
  target: number; sales: number; mySales: number; staff: number; split: number;
  engine: IncentiveEngineChoice; teamDubaiIt: number; myDubaiIt: number;
  bonusAed: number; days: number; monthDays: number;
}): IndividualEngineResult {
  const {target,sales,mySales,staff,split,engine,teamDubaiIt,myDubaiIt,bonusAed,days,monthDays}=input
  const base=calculateIncentive(target,sales,mySales,staff,engine==='legacy'?split:50)
  const invalid=(error:string)=>({...base,error,dubaiItBonus:0})
  if(base.error)return {...base,dubaiItBonus:0}
  if(!Number.isSafeInteger(teamDubaiIt)||teamDubaiIt<0||!Number.isSafeInteger(myDubaiIt)||myDubaiIt<0||
     myDubaiIt>teamDubaiIt||myDubaiIt*10000>mySales||(teamDubaiIt-myDubaiIt)*10000>sales-mySales||
     !Number.isFinite(bonusAed)||bonusAed<0||bonusAed>100000||Math.abs(bonusAed*100-Math.round(bonusAed*100))>1e-6)
    return invalid('Check team and personal Dubai It counts and the bonus amount.')
  if(![30,31].includes(monthDays)||!Number.isInteger(days)||days<0||days>monthDays)
    return invalid('Enter valid eligible calendar days.')
  try {
    const poolFils=toFils((engine==='legacy'?sales:sales-teamDubaiIt*10000)*base.tier.rate/100)
    const p1PoolFils=Math.round(poolFils*(engine==='legacy'?split:50)/100)
    const p2PoolFils=poolFils-p1PoolFils
    const denominator=engine==='scrooge'?sales-teamDubaiIt*10000:sales
    const numerator=engine==='scrooge'?mySales-myDubaiIt*10000:mySales
    const share=denominator>0?numerator/denominator:0
    const factor=engine==='legacy'?1:days/monthDays
    // No complete roster: conservative estimate before redistribution.
    const myP1=Math.floor(p1PoolFils/staff*factor+1e-7)/100
    // Scrooge P2 is based on the revenue actually generated, not calendar tenure.
    const p2Factor=engine==='scrooge'?1:factor
    const myP2=Math.floor(p2PoolFils*share*p2Factor+1e-7)/100
    const qualifies=engine==='legacy'?base.teamAchievement>=80:base.tier.rate>0
    const dubaiItBonus=qualifies?toFils(myDubaiIt*bonusAed)/100:0
    return {...base,totalPool:poolFils/100,p1Pool:p1PoolFils/100,p2Pool:p2PoolFils/100,
      myContribution:share*100,myP1,myP2,myTotal:myP1+myP2+dubaiItBonus,dubaiItBonus,
      nextTierInfo:engine==='legacy'?base.nextTierInfo:null}
  }catch(error){return invalid(error instanceof Error?error.message:'Invalid incentive estimate')}
}
