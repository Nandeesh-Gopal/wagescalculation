# Backend Updates - Frontend Integration

## Summary of Changes

All backend routes have been updated to match the frontend React Native app requirements.

## Changes Made

### 1. **Authentication Routes** (`routes/auth.js`)
- ✅ Updated response to include both `_id` and `id` fields for user object
- ✅ Added `contact` field to registration response
- ✅ Response format now matches frontend expectations

### 2. **Finance Routes** (`routes/finance.js`)
- ✅ Fixed to use `req.userId` instead of `req.user.id` (matches auth middleware)
- ✅ Added validation for required fields (type, amount, category)
- ✅ Proper error handling

### 3. **Wages Routes** (`routes/wages.js`)
- ✅ Fixed to use `req.userId` and `req.userRole` from auth middleware
- ✅ Added `supervisorOnly` middleware for protected routes
- ✅ Added validation for wage rule creation
- ✅ Added support for `ruleId` in wage calculations
- ✅ Fixed wage history to use `req.userId`

### 4. **Allocations Routes** (`routes/allocations.js`)
- ✅ Updated PUT endpoint to accept both `completedCount` (from frontend) and `unitsCompleted`
- ✅ Fixed stats endpoint to return:
  - `totalEmployees` - Count of active employees
  - `activeJobs` - Count of active jobs
  - `completedToday` - Allocations completed today
  - `pendingAllocations` - Allocations in assigned/in-progress status
- ✅ Response format matches frontend dashboard expectations

### 5. **Job Model** (`models/Job.js`)
- ✅ Changed location fields from `latitude/longitude` to `lat/lng` to match frontend
- ✅ Maintains backward compatibility in routes

### 6. **Job Routes** (`routes/jobs.js`)
- ✅ Updated to handle both `lat/lng` and `latitude/longitude` formats
- ✅ Normalizes location data to `lat/lng` format

### 7. **WageRecord Model** (`models/WageRecord.js`)
- ✅ Added `ruleId` field to reference the wage rule used

## API Endpoints Summary

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (protected)

### Allocations
- `GET /api/allocations` - Get all allocations (role-based)
- `GET /api/allocations/my-today` - Get today's allocations (employee)
- `GET /api/allocations/:id` - Get single allocation
- `POST /api/allocations` - Create allocation (supervisor only)
- `PUT /api/allocations/:id` - Update allocation (accepts `completedCount`)
- `GET /api/allocations/stats/overview` - Get dashboard stats (supervisor only)

### Finance
- `GET /api/finance` - Get user's transactions
- `POST /api/finance` - Create transaction
- `DELETE /api/finance/:id` - Delete transaction

### Wages
- `GET /api/wages/rules` - Get all wage rules
- `POST /api/wages/rules` - Create wage rule (supervisor only)
- `POST /api/wages/calculate` - Calculate wages (supervisor only)
- `GET /api/wages/my-history` - Get wage history (employee)

### Jobs
- `GET /api/jobs` - Get all active jobs
- `GET /api/jobs/:id` - Get single job
- `POST /api/jobs` - Create job (supervisor only)
- `PUT /api/jobs/:id` - Update job (supervisor only)
- `DELETE /api/jobs/:id` - Delete job (supervisor only)

### Employees
- `GET /api/employees` - Get all employees (supervisor only)
- `GET /api/employees/:id` - Get single employee (supervisor only)
- `POST /api/employees` - Create employee (supervisor only)
- `PUT /api/employees/:id` - Update employee (supervisor only)
- `DELETE /api/employees/:id` - Deactivate employee (supervisor only)

## Data Format Compatibility

### Job Location Format
- **Backend stores**: `{ lat, lng, address }`
- **Frontend expects**: `{ lat, lng, address }`
- ✅ Compatible

### Allocation Update
- **Frontend sends**: `{ status: 'completed', completedCount: number }`
- **Backend accepts**: Both `completedCount` and `unitsCompleted`
- ✅ Compatible

### User Response
- **Backend returns**: `{ _id, id, name, email, role, employeeId, contact }`
- **Frontend expects**: `{ _id, name, email, role, employeeId, contact }`
- ✅ Compatible

### Stats Response
- **Backend returns**: `{ totalEmployees, activeJobs, completedToday, pendingAllocations }`
- **Frontend expects**: `{ totalEmployees, activeJobs, completedToday, pendingAllocations }`
- ✅ Compatible

## Testing Checklist

- [ ] Test user registration and login
- [ ] Test employee dashboard (fetch today's allocations)
- [ ] Test job completion (update allocation with completedCount)
- [ ] Test supervisor dashboard (fetch stats)
- [ ] Test finance transactions (create, read, delete)
- [ ] Test wage rules (create, read)
- [ ] Test wage calculations
- [ ] Test job creation with location (lat/lng)

## Notes

- All routes use JWT authentication via `authMiddleware`
- Role-based access control implemented with `supervisorOnly` and `employeeOnly` middleware
- Error responses follow consistent format: `{ message: string }`
- All timestamps are in ISO format
- Location data normalized to `lat/lng` format throughout

