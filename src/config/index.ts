const DEV_API_URL = process?.env?.EXPO_PUBLIC_API_URL ;
const PROD_API_URL = 'https://api.sinkron.app';

export const API_BASE_URL = __DEV__ ? DEV_API_URL : PROD_API_URL;