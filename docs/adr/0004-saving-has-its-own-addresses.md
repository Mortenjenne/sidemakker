# Saving and publishing have their own addresses, not server actions

Next.js sends server actions one at a time and can't cancel them, so after one that got lost, "Gem igen" sent nothing. Now the browser gives up after ten seconds and really cancels. Each save carries a number, so an older one that was held up can't replace a newer one. A test fails if someone adds a server action, also because those can be called through any page.
