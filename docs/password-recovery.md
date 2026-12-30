# Récupération du mot de passe administrateur

Dans Supabase Auth, ajouter l’URL `https://<domaine>/admin/login/reinitialiser` aux URL de redirection autorisées. Configurer le modèle d’e-mail « Reset Password » avec un lien vers `{{ .SiteURL }}/admin/login/reinitialiser?token_hash={{ .TokenHash }}`. Utiliser l’URL du site correspondant à l’environnement et configurer l’envoi d’e-mails Supabase. Le lien est à usage unique et expire selon les paramètres Supabase.
