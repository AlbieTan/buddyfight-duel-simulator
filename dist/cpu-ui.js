/* CPU decisions stay local; online matches are always controlled by their fighters. */
'use strict';
const beforePolicyTrialAI=trialAI;
trialAI=function(){
 if(isOnline())return;
 if(typeof practice!=='undefined'&&practice)return beforePolicyTrialAI();
 if(!game?.players.some(p=>p.deckId))return beforePolicyTrialAI();
 if(!game.pending&&game.phase==='main'&&++aiSteps>35)return game.advance();
 if(!game.pending&&game.phase==='charge')aiSteps=0;
 const choice=BuddyCPU.plan(game,1);
 if(choice)return game[choice.method](...choice.args);
 return beforePolicyTrialAI();
};
