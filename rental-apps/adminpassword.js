   const bcrypt = require('bcrypt');
   const { Client } = require('pg');

   async function changePassword(username, currentPassword, newPassword) {
       const client = new Client({
           user: 'postgres',     // Replace with your actual username
           host: '10.0.0.251',
           database: 'rental_management',  // Replace with your actual database name
           password: 'Analys@2085',   // Replace with your actual password
           port: 5432,
       });

       await client.connect();

       // Step 1: Fetch the user from the database
       const res = await client.query('SELECT password_hash FROM users WHERE username = $1', [username]);
       const user = res.rows[0];

       if (!user) {
           console.log('User not found');
           await client.end();
           return;
       }

       // Step 2: Verify the current password
       const match = await bcrypt.compare(currentPassword, user.password_hash);
       if (!match) {
           console.log('Current password is incorrect');
           await client.end();
           return;
       }

       // Step 3: Hash the new password
       const newHashedPassword = await bcrypt.hash(newPassword, 10);

       // Step 4: Update the password in the database
       await client.query('UPDATE users SET password_hash = $1 WHERE username = $2', [newHashedPassword, username]);
       console.log('Password changed successfully!');

       await client.end();
   }

   // Usage
   changePassword('admin', 'current_password', 'new_password123'); // Replace with actual values
