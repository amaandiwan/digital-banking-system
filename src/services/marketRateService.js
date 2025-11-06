const DEBUG_MODE = process.env.REACT_APP_DEBUG_MODE === 'true' || true;

const logRequest = (api, params = {}) => {
    if (!DEBUG_MODE) return;

    console.group(`🚀 Market Rate API Request: ${api}`);
    console.log('📍 API:', api);
    if (Object.keys(params).length > 0) {
        console.log('📦 Parameters:', params);
    }
    console.groupEnd();
};

/**
 * Log response details
 */
const logResponse = (api, data, duration) => {
    if (!DEBUG_MODE) return;

    console.group(`✅ Market Rate API Response: ${api}`);
    console.log('📍 API:', api);
    console.log('⏱️ Duration:', duration, 'ms');
    console.log('📦 Response Data:', data);
    console.groupEnd();
};

/**
 * Log error details
 */
const logError = (api, error, duration) => {
    if (!DEBUG_MODE) return;

    console.group(`❌ Market Rate API Error: ${api}`);
    console.log('📍 API:', api);
    console.log('⏱️ Duration:', duration, 'ms');
    console.log('🔴 Error:', error.message);
    console.groupEnd();
};

/**
 * Fetch Gold Price (INR per 10 grams)
 * Using MetalPriceAPI (free tier)
 */
const fetchGoldPrice = async () => {
    const startTime = Date.now();
    try {
        // Gold price in USD per troy ounce
        const response = await fetch('https://api.metalpriceapi.com/v1/latest?api_key=goldapi&base=USD&currencies=XAU');
        const data = await response.json();
        
        if (data.success && data.rates && data.rates.XAU) {
            // Convert: 1 troy oz = 31.1035 grams, USD to INR ≈ 83
            const pricePerOunce = 1 / data.rates.XAU; // USD per troy ounce
            const pricePerGram = pricePerOunce / 31.1035; // USD per gram
            const pricePerGramINR = pricePerGram * 88; // INR per gram
            const pricePer10GramINR = pricePerGramINR * 10; // INR per 10 grams
            
            const duration = Date.now() - startTime;
            logResponse('Gold Price', { price: pricePer10GramINR.toFixed(2) }, duration);
            
            return parseFloat(pricePer10GramINR.toFixed(2));
        }
        throw new Error('Invalid response from Gold API');
    } catch (error) {
        const duration = Date.now() - startTime;
        logError('Gold Price', error, duration);
        // Return fallback price
        return 123549 + " Per 10 Grams"; // 56200 per 10 grams fallback adjusted
    }
};

/**
 * Fetch Silver Price (INR per gram)
 */
const fetchSilverPrice = async () => {
    const startTime = Date.now();
    try {
        // Silver price in USD per troy ounce
        const response = await fetch('https://api.metalpriceapi.com/v1/latest?api_key=silverapi&base=USD&currencies=XAG');
        const data = await response.json();
        
        if (data.success && data.rates && data.rates.XAG) {
            // Convert: 1 troy oz = 31.1035 grams, USD to INR ≈ 83
            const pricePerOunce = 1 / data.rates.XAG; // USD per troy ounce
            const pricePerGram = pricePerOunce / 31.1035; // USD per gram
            const pricePerGramINR = pricePerGram * 83; // INR per gram
            
            const duration = Date.now() - startTime;
            logResponse('Silver Price', { price: pricePerGramINR.toFixed(2) }, duration);
            
            return parseFloat(pricePerGramINR.toFixed(2));
        }
        throw new Error('Invalid response from Silver API');
    } catch (error) {
        const duration = Date.now() - startTime;
        logError('Silver Price', error, duration);
        // Return fallback price
        return 1515 +" Per Kg"; // 735 per gram fallback adjusted to per kg
    }
};

/**
 * Fetch USD to INR Exchange Rate
 * Using Exchangerate API (free tier)
 */
const fetchUSDRate = async () => {
    const startTime = Date.now();
    try {
        logRequest('USD Rate');
        
        const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
        const data = await response.json();
        
        if (data.rates && data.rates.INR) {
            const duration = Date.now() - startTime;
            logResponse('USD Rate', { rate: data.rates.INR }, duration);
            
            return parseFloat(data.rates.INR.toFixed(2));
        }
        throw new Error('Invalid response from USD API');
    } catch (error) {
        const duration = Date.now() - startTime;
        logError('USD Rate', error, duration);
        // Return fallback rate
        return 83.5;
    }
};

/**
 * Fetch EUR to INR Exchange Rate
 */
const fetchEURRate = async () => {
    const startTime = Date.now();
    try {
        logRequest('EUR Rate');
        
        const response = await fetch('https://api.exchangerate-api.com/v4/latest/EUR');
        const data = await response.json();
        
        if (data.rates && data.rates.INR) {
            const duration = Date.now() - startTime;
            logResponse('EUR Rate', { rate: data.rates.INR }, duration);
            
            return parseFloat(data.rates.INR.toFixed(2));
        }
        throw new Error('Invalid response from EUR API');
    } catch (error) {
        const duration = Date.now() - startTime;
        logError('EUR Rate', error, duration);
        // Return fallback rate
        return 90.2;
    }
};

/**
 * Fetch all market rates
 * @returns {Promise<Object>} Object containing all rates
 */
export const fetchMarketRates = async () => {
    console.log('📊 Fetching latest market rates...');
    
    const startTime = Date.now();
    
    try {
        // Fetch all rates in parallel for better performance
        const [gold, silver, usd, eur] = await Promise.all([
            fetchGoldPrice(),
            fetchSilverPrice(),
            fetchUSDRate(),
            fetchEURRate(),
        ]);
        
        const rates = {
            Gold: gold,
            Silver: silver,
            USD: usd,
            EUR: eur,
        };
        
        const duration = Date.now() - startTime;
        console.log(`✅ All market rates fetched successfully in ${duration}ms`);
        console.log('📦 Rates:', rates);
        
        return rates;
    } catch (error) {
        const duration = Date.now() - startTime;
        console.error(`❌ Failed to fetch market rates in ${duration}ms:`, error.message);
        
        // Return fallback rates
        return {
            Gold: 56200,
            Silver: 735,
            USD: 83.5,
            EUR: 90.2,
        };
    }
};

/**
 * Get timestamp of last update
 * @returns {string} Formatted timestamp
 */
export const getLastUpdateTime = () => {
    const now = new Date();
    return now.toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    });
};
