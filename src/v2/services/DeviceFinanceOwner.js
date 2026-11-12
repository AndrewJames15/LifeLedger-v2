/** Guard against displaying SQLite finance data from a different account.
 * Existing offline tables do not have per-row user_id. Do not delete records automatically. */
import AsyncStorage from '@react-native-async-storage/async-storage';
const KEY='lifeledger:v2:finance-device-owner:v1';
export async function verifyFinanceDeviceOwner(userId){
 if(!userId)return false;
 const owner=await AsyncStorage.getItem(KEY);
 if(owner && owner!==userId)return false;
 if(!owner)await AsyncStorage.setItem(KEY,userId);
 return true;
}
