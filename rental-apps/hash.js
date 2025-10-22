   const bcrypt = require('bcrypt');

   const newPassword = 'Analys@2085'; // Your new password
   const saltRounds = 10; // Number of salt rounds

   bcrypt.hash(newPassword, saltRounds, (err, hash) => {
       if (err) {
           console.error(err);
       } else {
           console.log('Hashed Password:', hash);
       }
   });
