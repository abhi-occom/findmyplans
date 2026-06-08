# API Pricing Troubleshooting Guide

## Issue
DODO plans from the API are showing only the original price but not the promotional price.

## Root Cause Analysis

Based on the scraper code (`scrape/providers/dodo.py`), the DODO scraper correctly extracts:
- `price` - Regular monthly price
- `promo_price` - Promotional price (when active)

The API normalization function in `src/api/plans.ts` is set up to handle these fields.

## Debug Steps

### 1. Check Browser Console

Open your browser's Developer Tools (F12) and check the Console tab when the page loads. You should see debug logs like:

```
🔍 DODO Plan Debug: {
  planName: "Dodo NBN 1000",
  rawPrice: 129,
  normalizedPrice: 129,
  rawPromoPrice: 109,
  normalizedPromoPrice: 109,
  willShowPromo: true,
  allRawFields: ["id", "provider", "plan_name", "price", "promo_price", ...]
}
```

### 2. Verify API Response

Check the API response directly by visiting: `http://localhost:5000/api/plans/all`

Look for DODO plans in the response and verify the data structure:

```json
{
  "success": true,
  "plans": [
    {
      "provider": "dodo",
      "plan_name": "Dodo NBN 1000",
      "download_speed": 1000,
      "upload_speed": 94,
      "price": 129.00,
      "promo_price": 109.00,  // ← This field must be present and valid
      "promo_period": "6 months",
      "network_type": "NBN",
      "source_url": "https://www.dodo.com/nbn"
    }
  ]
}
```

### 3. Common Issues & Fixes

#### Issue 1: `promo_price` field is missing from API response

**Symptom**: Console shows `rawPromoPrice: undefined`

**Fix**: 
- Check if the scraper is running correctly
- Verify the scraper output: `cd scrape && python providers/dodo.py`
- Ensure the API is returning the scraped data correctly

#### Issue 2: `promo_price` equals `price` or is 0

**Symptom**: Console shows `willShowPromo: false` even though `promo_price` exists

**Current Logic**: The normalization function filters out promo prices that are:
- Equal to 0
- Greater than or equal to the regular price

**Fix Applied**: The code now validates that `promoPrice > 0 && promoPrice < price` before displaying.

#### Issue 3: Field name mismatch

**Symptom**: Console shows `rawPromoPrice: undefined` but `allRawFields` includes a different pricing field

**Supported Field Names**:
- `promo_price` (standard from scraper)
- `promoPrice` (camelCase variant)
- `promotional_price`
- `discounted_price`
- `sale_price`

If your API uses a different field name, add it to the normalization function in `src/api/plans.ts`.

#### Issue 4: API server not running

**Symptom**: Network error in console, no plans loading

**Fix**:
```bash
cd scrape
# Start the API server (check scrape/README.md for exact command)
python main.py --serve
# or
flask run
```

## Enhanced Normalization Logic

The updated `normalizeScrapePlan` function now:

1. ✅ Checks multiple field name variations for promotional pricing
2. ✅ Validates that promo price is valid (> 0 and < regular price)
3. ✅ Provides detailed console debugging for DODO plans
4. ✅ Logs all available fields from the API response

## Testing the Fix

### Step 1: Check API Response
```bash
curl http://localhost:5000/api/plans/all | jq '.plans[] | select(.provider == "dodo")'
```

Expected output should include both `price` and `promo_price`:
```json
{
  "provider": "dodo",
  "plan_name": "Dodo NBN 1000",
  "price": 129,
  "promo_price": 109,
  ...
}
```

### Step 2: Check Browser Console

1. Open the app in your browser
2. Open Developer Tools (F12)
3. Go to Console tab
4. Look for debug logs starting with "🔍 DODO Plan Debug:"
5. Verify:
   - `rawPromoPrice` is not `undefined`
   - `normalizedPromoPrice` is a valid number
   - `willShowPromo` is `true`

### Step 3: Visual Verification

In the plans table, DODO plans should display:
- **$109/mo** in bright mint/green color (promotional price)
- **~~$129/mo~~** in gray with strikethrough below it (original price)

## If Prices Still Don't Show

### Check 1: Ensure API URL is correct

In `.env` or `.env.local`, verify:
```
VITE_SCRAPE_API_URL=http://localhost:5000
```

### Check 2: Clear browser cache

Sometimes old API responses get cached:
1. Open DevTools (F12)
2. Right-click the Refresh button
3. Select "Empty Cache and Hard Reload"

### Check 3: Verify CSS is loaded

In DevTools:
1. Go to Elements tab
2. Find a DODO plan row with promotional pricing
3. Inspect the pricing cell
4. Check that elements have classes:
   - `.pp-price-wrap`
   - `.pp-price-promo`
   - `.pp-price-original`
5. Verify computed styles show:
   - `display: block !important`
   - `visibility: visible !important`
   - `opacity: 1 !important`

### Check 4: Network tab inspection

1. Open DevTools → Network tab
2. Reload the page
3. Look for the API call to `/api/plans/all`
4. Click on it and check the Response tab
5. Search for "dodo" in the response
6. Verify `promo_price` field exists and has a value

## Manual API Testing

If the scraper isn't running or you need to test quickly, you can temporarily add a mock DODO plan to the static data in `src/data/plans.ts`:

```typescript
{
  id: "dodo-test",
  provider: "Dodo",
  planName: "NBN 1000 (Test)",
  speed: 1000,
  price: 129,
  promoPrice: 109,
  rating: 3.9,
  ratingCount: 4200,
  technology: "FTTP",
  states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"],
  url: "https://www.dodo.com/nbn"
}
```

This bypasses the API entirely and will definitely show both prices if the CSS is working correctly.

## Contact Points

If issues persist:
1. Check the debug console output
2. Verify the API response structure
3. Ensure the scraper is extracting `promo_price` correctly
4. Verify the frontend is receiving and normalizing the data correctly

## Summary

The fix includes:
- ✅ Enhanced field name detection (5 different variations)
- ✅ Promotional price validation logic
- ✅ Detailed console debugging
- ✅ CSS fixes with `!important` flags
- ✅ Static DODO plan data as fallback
- ✅ Comprehensive troubleshooting guide
