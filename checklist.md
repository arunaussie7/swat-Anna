# Police Department Record Management - Manual Testing Checklist

## Pre-Testing Setup
- [ ] Ensure Supabase is running and configured
- [ ] Set environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`
- [ ] Run database migrations: `supabase migration up`
- [ ] Start development server: `npm run dev`

## Authentication & User Management

### Branch Officer (branch_officer)
- [ ] Navigate to `/officer/signup`
- [ ] Fill in all required fields (first name, last name, email, phone, designation, password)
- [ ] Verify password match validation shows error when passwords don't match
- [ ] Submit form and verify account creation
- [ ] Log in at `/officer/login`
- [ ] Verify redirect to dashboard after successful login
- [ ] Verify header shows officer name and designation

### Higher Officer (higher_officer)
- [ ] Navigate to `/higher-officer/signup`
- [ ] Complete signup form
- [ ] Verify password match validation
- [ ] Log in at `/higher-officer/login`
- [ ] Verify dashboard access

### Admin (admin)
- [ ] Navigate to `/admin/signup`
- [ ] Complete signup form (including city field)
- [ ] Verify password match validation
- [ ] Log in at `/admin/login`
- [ ] Verify dashboard access

## Accused Record Management

### Add Accused Record
- [ ] Log in as Branch Officer
- [ ] Click "Add Accused" button
- [ ] Fill in required fields:
  - [ ] First Name
  - [ ] Last Name
  - [ ] Phone Number 1
  - [ ] Category
  - [ ] Crime Description
- [ ] Upload accused photo - verify preview appears
- [ ] Upload FIR copy (image or PDF) - verify preview appears
- [ ] Submit form
- [ ] Verify record appears in table with photo thumbnail
- [ ] Verify record shows "Punishment Stage" as default status

### View Accused Records
- [ ] Verify all records display with photo thumbnails (or "No Photo" placeholder)
- [ ] Verify search functionality works (by name, category)
- [ ] Verify status badges display correctly:
  - [ ] Green badge for "Released"
  - [ ] Red badge for "Punishment Stage"
- [ ] Verify registered by name displays correctly
- [ ] Verify dates format correctly

### Modify Accused Record
- [ ] Click Modify button on a record
- [ ] Verify form pre-populates with existing data
- [ ] Verify existing photo and FIR previews display
- [ ] Change text fields (name, category, status)
- [ ] Upload new photo - verify preview updates
- [ ] Upload new FIR copy - verify preview updates
- [ ] Change status to "Released" or "Punishment Stage"
- [ ] Submit changes
- [ ] Verify success toast message
- [ ] Verify record updates in table
- [ ] Verify modification entry created in database (check modifications table)

### Delete Accused Record (Admin Only)
- [ ] Log in as Admin
- [ ] Click delete button on a record
- [ ] Confirm deletion
- [ ] Verify record removed from table

## PDF Generation

### Generate PDF from Branch Officer Dashboard
- [ ] Log in as Branch Officer
- [ ] Click "Generate PDF" button
- [ ] Select start date and end date
- [ ] Click "Generate PDF"
- [ ] Verify PDF downloads
- [ ] Open PDF and verify:
  - [ ] Header with officer name and designation
  - [ ] Date range displayed
  - [ ] Table with all records
  - [ ] Images embedded in PDF (photos visible)
  - [ ] Detailed information for each record
  - [ ] FIR images embedded (if available)

### Generate PDF from Higher Officer Dashboard
- [ ] Log in as Higher Officer
- [ ] Generate PDF with date range
- [ ] Verify PDF contains all branch records
- [ ] Verify images embedded

### Generate PDF from Admin Dashboard
- [ ] Log in as Admin
- [ ] Generate PDF with date range
- [ ] Verify PDF contains all records across all branches
- [ ] Verify images embedded

## Edge Cases & Error Handling

### File Upload
- [ ] Try uploading unsupported file type - verify error message
- [ ] Try uploading file larger than 5MB - verify error handling
- [ ] Upload image, then modify and upload new image - verify old image replaced

### Form Validation
- [ ] Try submitting form with missing required fields - verify error messages
- [ ] Try submitting with invalid email format - verify validation
- [ ] Try submitting with phone number less than 10 digits - verify validation

### Image Handling
- [ ] Add record without photo - verify "No Photo" placeholder displays
- [ ] Add record with photo - verify photo displays correctly
- [ ] Modify record and change photo - verify new photo displays
- [ ] Verify images persist after page refresh
- [ ] Verify images persist after server restart (if applicable)

### Search Functionality
- [ ] Search by first name
- [ ] Search by last name
- [ ] Search by category
- [ ] Search with no results - verify "No records found" message
- [ ] Clear search - verify all records display

### Status Management
- [ ] Verify status dropdown only shows "Released" and "Punishment Stage"
- [ ] Change status from "Punishment Stage" to "Released" - verify badge updates
- [ ] Verify status changes are saved correctly

## Cross-Role Testing

### Higher Officer Access
- [ ] Higher Officer can view all branch records
- [ ] Higher Officer can modify records
- [ ] Higher Officer cannot delete records (only admin)

### Admin Access
- [ ] Admin can view all records
- [ ] Admin can modify records
- [ ] Admin can delete records

### Data Consistency
- [ ] Verify registered_by shows correct officer name
- [ ] Verify modified_by updates when record is modified
- [ ] Verify modification entries are created in modifications table
- [ ] Verify timestamps update correctly

## Performance & Responsiveness

### UI Responsiveness
- [ ] Test on mobile device - verify images scale correctly
- [ ] Test on tablet - verify layout adapts
- [ ] Test on desktop - verify full functionality
- [ ] Verify long text wraps correctly in tables

### Image Loading
- [ ] Verify images load quickly
- [ ] Verify fallback placeholder shows if image fails to load
- [ ] Verify no broken image links

## Security & Access Control

### Unauthorized Access
- [ ] Try accessing dashboard without login - verify redirect to login
- [ ] Try accessing wrong role dashboard - verify access denied
- [ ] Verify session persists after page refresh
- [ ] Verify logout clears session

### Data Integrity
- [ ] Verify only authenticated users can add/modify records
- [ ] Verify RLS policies work correctly
- [ ] Verify file uploads are stored securely

## Post-Testing Verification

### Database Verification
- [ ] Check accused_records table has all required fields
- [ ] Check modifications table has entries for modified records
- [ ] Check profiles table has user information
- [ ] Verify foreign key relationships are intact

### File Storage Verification
- [ ] Verify uploaded images are stored in Supabase Storage
- [ ] Verify file paths are stored correctly in database
- [ ] Verify images are accessible via public URLs

## Rollback Testing (if needed)

### Backup Verification
- [ ] Verify backup folder exists: `backup/cursor-backup-{timestamp}`
- [ ] Verify database backup exists (if applicable)
- [ ] Test rollback procedure:
  - [ ] Restore from backup
  - [ ] Verify original state restored

## Notes
- All tests should be performed in a clean environment
- Document any issues found during testing
- Take screenshots of any errors or unexpected behavior
- Verify all fixes are working as expected

