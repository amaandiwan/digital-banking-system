// verificationService.js
import axios from 'axios';

// Load environment variables - use full URLs now (no proxy)
const VERIFICATION_API_URL = process.env.REACT_APP_VERIFICATION_API_URL || 'http://localhost:8080/bank';

// Enable debug mode
const DEBUG_MODE = process.env.REACT_APP_DEBUG_MODE === 'true' || true;

/**
 * Log request details in curl format
 */
const logRequest = (method, url, headers, data = null) => {
    if (!DEBUG_MODE) return;

    console.group(`🚀 API Request: ${method} ${url}`);
    console.log('📍 URL:', url);
    console.log('🔧 Method:', method);
    console.log('📋 Headers:', headers);
    
    if (data) {
        console.log('📦 Request Body:', JSON.stringify(data, null, 2));
    }

    // Generate curl command
    let curlCommand = `curl --location '${url}'`;
    
    Object.keys(headers).forEach(key => {
        curlCommand += ` \\\n--header '${key}: ${headers[key]}'`;
    });
    
    if (data) {
        curlCommand += ` \\\n--data '${JSON.stringify(data)}'`;
    }
    
    console.log('💻 Equivalent cURL command:');
    console.log(curlCommand);
    console.groupEnd();
};

/**
 * Log response details
 */
const logResponse = (method, url, status, data, duration) => {
    if (!DEBUG_MODE) return;

    console.group(`✅ API Response: ${method} ${url}`);
    console.log('📍 URL:', url);
    console.log('📊 Status:', status);
    console.log('⏱️ Duration:', duration, 'ms');
    console.log('📦 Response Data:', JSON.stringify(data, null, 2));
    console.groupEnd();
};

/**
 * Log error details
 */
const logError = (method, url, error, duration) => {
    if (!DEBUG_MODE) return;

    console.group(`❌ API Error: ${method} ${url}`);
    console.log('📍 URL:', url);
    console.log('⏱️ Duration:', duration, 'ms');
    
    if (error.response) {
        console.log('📊 Status:', error.response.status);
        console.log('📦 Error Response:', JSON.stringify(error.response.data, null, 2));
        console.log('📋 Response Headers:', error.response.headers);
    } else if (error.request) {
        console.log('🔴 No response received from server');
        console.log('📦 Request Details:', error.request);
    } else {
        console.log('🔴 Error:', error.message);
    }
    
    console.groupEnd();
};

/**
 * Request OTP for customer login
 * @param {Object} otpRequest - Object containing customerId
 * @returns {Promise} Response with success message
 */
export const requestOtp = async (otpRequest) => {
    const url = `${VERIFICATION_API_URL}/verification/requestOtp`;
    const method = 'POST';
    const headers = { 
        'Content-Type': 'application/json'
    };
    const startTime = Date.now();

    // Log request
    logRequest(method, url, headers, otpRequest);

    try {
        const response = await axios.post(url, otpRequest, { 
            headers,
            withCredentials: true
        });
        const duration = Date.now() - startTime;
        
        // Log successful response
        logResponse(method, url, response.status, response.data, duration);
        
        // Check if response is successful (status 200-299)
        if (response.status >= 200 && response.status < 300) {
            return response.data;
        } else {
            throw new Error('Failed to send OTP');
        }
    } catch (error) {
        const duration = Date.now() - startTime;
        
        // Log error
        logError(method, url, error, duration);

        if (error.response) {
            // Server responded with error status (4xx, 5xx)
            const status = error.response.status;
            const message = error.response.data?.message || error.response.data?.error;
            
            if (status === 400) {
                throw new Error(message || 'Invalid customer ID');
            } else if (status === 404) {
                throw new Error(message || 'Customer not found');
            } else if (status === 500) {
                throw new Error(message || 'Server error. Please try again later');
            } else {
                throw new Error(message || 'Failed to send OTP');
            }
        } else if (error.request) {
            // Request made but no response received
            throw new Error('Network error. Please check your connection and ensure verification service is running on port 8080.');
        } else {
            // Something else happened
            throw new Error('Failed to send OTP. Please try again.');
        }
    }
};

/**
 * Verify OTP entered by customer
 * @param {Object} verifyRequest - Object containing customerId and token (OTP)
 * @returns {Promise} Response with verification status
 */
export const verifyOtp = async (verifyRequest) => {
    const url = `${VERIFICATION_API_URL}/verification/verifyOtp`;
    const method = 'POST';
    const headers = { 
        'Content-Type': 'application/json'
    };
    const startTime = Date.now();

    // Log request
    logRequest(method, url, headers, verifyRequest);

    try {
        const response = await axios.post(url, verifyRequest, { 
            headers,
            withCredentials: true
        });
        const duration = Date.now() - startTime;
        
        // Log successful response
        logResponse(method, url, response.status, response.data, duration);
        
        // Check if response is successful (status 200-299)
        if (response.status >= 200 && response.status < 300) {
            return response.data;
        } else {
            throw new Error('OTP verification failed');
        }
    } catch (error) {
        const duration = Date.now() - startTime;
        
        // Log error
        logError(method, url, error, duration);

        if (error.response) {
            // Server responded with error status (4xx, 5xx)
            const status = error.response.status;
            const message = error.response.data?.message || error.response.data?.error;
            
            if (status === 400) {
                throw new Error(message || 'Invalid OTP or customer ID');
            } else if (status === 401) {
                throw new Error(message || 'Invalid or expired OTP');
            } else if (status === 404) {
                throw new Error(message || 'Customer not found');
            } else if (status === 500) {
                throw new Error(message || 'Server error. Please try again later');
            } else {
                throw new Error(message || 'OTP verification failed');
            }
        } else if (error.request) {
            // Request made but no response received
            throw new Error('Network error. Please check your connection and ensure verification service is running on port 8080.');
        } else {
            // Something else happened
            throw new Error('OTP verification failed. Please try again.');
        }
    }
};
