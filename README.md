# Drupal SDC Completions

Provides autocomplete for including SDCs into your twig templates

## Features

- Typing `mytheme:` or `mymodule:` will show a list of discovered SDCs within that namespace.
- Automatically creates props and slots based off your component.yml file.
- Automatically updates completions when a component.yml files changes.

## Configure Component Directories

Add the following to your VS Code settings (`.vscode/settings.json` in your workspace):

```json
{
  "drupalSdc.sdcDirectories": [
    "docroot/themes/custom/mytheme/components",
    "docroot/modules/custom/mymodule/components"
  ],
}
```

## Important!
- This extension is opinionated about how SDCs are included
- This extension does not use the twig `embed` for slots. This is to avoid variable scope issues and 'prop drilling'. Instead this
extension uses `set` and `endset`
- This extension by default adds the `with_context: false` to prevent variables from being inherited.
- This extension uses the include function, not the [include statement](https://twig.symfony.com/doc/3.x/tags/include.html)

## Local Development
```
npm run package
code --install-extension ~/sites/drupal-sdc/drupal-sdc-autocomplete-0.1.0.vsix
```