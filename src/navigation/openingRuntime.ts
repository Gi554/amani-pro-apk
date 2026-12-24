import * as SecureStore from 'expo-secure-store';
import {seasonAt} from '../theme';
import {createOpeningGate} from './openingGate';

const key='amani-pro.opening-2027';
export const opening=createOpeningGate({
  read:()=>SecureStore.getItemAsync(key),
  write:value=>SecureStore.setItemAsync(key,value),
},()=>seasonAt(new Date())!==null);
