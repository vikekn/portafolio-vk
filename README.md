# portafolio-vk
html / js

Las páginas en español son las fuentes del contenido. Las versiones en inglés se generan con traducciones propias de `translations/en.json`, sin Google Translate.

Después de editar una página en español o una traducción, actualizo las versiones en inglés con:

```powershell
python tools/build_english.py
```

El generador conserva el formato de los enlaces: `Discord` pasa a `Discord-en` y `Paginas_Proyectos/ecommerce.html` pasa a `Paginas_Proyectos/ecommerce-en.html`. También conserva los destinos existentes `curriculum-eng` y `thanks`.

GitHub Pages publica los HTML y JavaScript generados. Python solo se usa localmente para regenerarlos; no es necesario en el servidor.
