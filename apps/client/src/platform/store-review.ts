import {Capacitor,registerPlugin} from '@capacitor/core';
import {Preferences} from '@capacitor/preferences';

export const STORE_REVIEW_KEY='cloud-garden-store-review-level10-v1';
interface ReviewServices {
 available():boolean;
 read():Promise<string|null>;
 remember():Promise<void>;
 request():Promise<void>;
}

/** The saved flag records an attempt, not a rating: stores never report that result. */
export function createStoreReviewRequester(services:ReviewServices){
 let attempted=false,inFlight=false;
 return async(nextLevel:number,stillReady:()=>boolean=()=>true):Promise<void>=>{
  if(!Number.isSafeInteger(nextLevel)||nextLevel<=10||attempted||inFlight||!services.available()||!stillReady())return;
  inFlight=true;
  try{
   if(await services.read()){attempted=true;return;}
   if(!stillReady())return;
   // Persist before calling either store, including when it suppresses or fails the request.
   await services.remember();
   attempted=true;
   if(stillReady())await services.request();
  }catch{
   // Review UI and storage failures must never interrupt puzzle progress.
  }finally{inFlight=false;}
 };
}

const GardenReview=registerPlugin<{requestReview():Promise<void>}>('GardenReview');
export const requestStoreReviewAfterLevel10=createStoreReviewRequester({
 available:()=>Capacitor.isNativePlatform()&&Capacitor.isPluginAvailable('GardenReview'),
 read:async()=>(await Preferences.get({key:STORE_REVIEW_KEY})).value,
 remember:()=>Preferences.set({key:STORE_REVIEW_KEY,value:'requested'}),
 request:()=>GardenReview.requestReview(),
});
