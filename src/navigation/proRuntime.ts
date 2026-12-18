import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import {AppState} from 'react-native';
import {createProApi} from '../api/proApi';
import {createProSession} from '../services/proSession';

import deployment from '../../deployment.cjs';
const key=deployment.sessionKey;
export const session=createProSession(createProApi(),{
  read:()=>SecureStore.getItemAsync(key),
  write:value=>SecureStore.setItemAsync(key,value),
  clear:async()=>{
    try{await SecureStore.deleteItemAsync(key);}
    catch{await SecureStore.setItemAsync(key,'null');}
  }
},async()=>{
  const result=await LocalAuthentication.authenticateAsync({
    promptMessage:'Déverrouiller Amani Pro',cancelLabel:'Annuler',disableDeviceFallback:false
  });
  return result.success;
},()=>AppState.currentState==='active');
