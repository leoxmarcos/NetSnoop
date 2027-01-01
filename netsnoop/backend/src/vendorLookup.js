// Handles OUI MAC vendor identification
const axios = require('axios');

// Local memory cache to prevent duplicate requests and hitting rate limits
const vendorCache = {};

/**
 * Delay execution for a given number of milliseconds.
 * Useful for rate limiting API requests.
 */
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Looks up the vendor for a given MAC address using api.macvendors.com
 * @param {string} macAddress 
 * @returns {Promise<string>} Vendor name or "Unknown"
 */
async function lookupVendor(macAddress) {
  // Normalize MAC address (e.g., uppercase) for cache consistency
  const normalizedMac = macAddress.toUpperCase().trim();

  // Check the local memory cache first
  if (vendorCache[normalizedMac]) {
    return vendorCache[normalizedMac];
  }

  try {
    // Add a small delay to respect the free tier rate limits (~1 req/sec)
    await delay(1000);
    
    // Fetch from API using Axios
    const response = await axios.get(`https://api.macvendors.com/${encodeURIComponent(normalizedMac)}`);
    
    vendorCache[normalizedMac] = response.data;
    return response.data;
  } catch (error) {
    if (error.response && error.response.status === 429) {
      console.warn(`Rate limit hit for ${normalizedMac}, retrying after 3 seconds...`);
      await delay(3000);
      try {
        const retryResponse = await axios.get(`https://api.macvendors.com/${encodeURIComponent(normalizedMac)}`);
        vendorCache[normalizedMac] = retryResponse.data;
        return retryResponse.data;
      } catch (retryError) {
        // Fail gracefully
      }
    }
    
    // Typically returns 404 if the vendor is unknown, or we failed
    vendorCache[normalizedMac] = 'Unknown';
    return 'Unknown';
  }
}

module.exports = {
  lookupVendor,
  vendorCache
};
