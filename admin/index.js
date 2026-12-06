<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Administration - ALVADO OFFICIEL STORE</title>
<style>
body{font-family:Arial,sans-serif;background:#f4f4f4;margin:0;padding:20px}
.container{max-width:420px;margin:60px auto;background:white;padding:25px;border-radius:12px}
h1{text-align:center;color:#f36b21;font-size:24px}
input,button{width:100%;padding:14px;margin-top:15px;box-sizing:border-box}
button{background:#f36b21;color:white;border:0;border-radius:6px;font-weight:bold}
#message{text-align:center;margin-top:15px}
</style>
</head>
<body>
<div class="container">
<h1>ALVADO OFFICIEL STORE</h1>
<h2>Connexion administrateur</h2>
<form id="loginForm">
<input id="password" type="password" placeholder="Mot de passe administrateur" required>
<button type="submit">Se connecter</button>
</form>
<p id="message"></p>
</div>
<script>
document.getElementById("loginForm").addEventListener("submit",async function(e){
  e.preventDefault();
  const message=document.getElementById("message");
  message.textContent="Connexion en cours...";
  try{
    const response=await fetch("/api/admin-login",{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({password:document.getElementById("password").value})
    });
    const result=await response.json();
    if(response.ok && result.success){
      message.textContent="Connexion réussie.";
      window.location.href="/admin/dashboard";
    }else{
      message.textContent=result.message || "Connexion refusée.";
    }
  }catch(error){
    message.textContent="Erreur de connexion. Réessaie.";
  }
});
</script>
</body>
</html>
