<script lang="ts">
	import {
		CreditCard,
		EllipsisVertical,
		LogOut,
		Bell,
		CircleUser,
		VenetianMask
	} from '@lucide/svelte';
	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { authClient } from '#lib/auth-client.js';
	import { showErrorToast } from '#lib/toast.js';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	let { user }: { user: { name: string; email: string; avatar: string } } = $props();

	const sidebar = Sidebar.useSidebar();

	// Set when an admin is impersonating this session (admin plugin)
	const session = authClient.useSession();
	let isImpersonating = $derived(Boolean($session.data?.session.impersonatedBy));

	async function handleStopImpersonating() {
		try {
			const { error } = await authClient.admin.stopImpersonating();
			if (error) throw new Error(error.message);
			// Refresh the convex_jwt cookie for the restored admin session —
			// it's only re-issued on get-session, and SSR loads read it directly
			await authClient.getSession({ query: { disableCookieCache: true } });
			// Full reload so the Convex client picks up the admin session again
			window.location.assign('/admin/users');
		} catch (error) {
			showErrorToast(error, 'Failed to stop impersonating');
		}
	}

	// Get user initials from name
	const initials = $derived.by(() => {
		const nameParts = user.name?.split(' ') || [];
		if (nameParts.length >= 2) {
			return `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase();
		}
		return (user.name?.[0] || 'U').toUpperCase();
	});

	async function handleSignOut() {
		try {
			await authClient.signOut();
			goto(resolve('auth/sign-in'));
		} catch (e) {
			console.error('Failed to sign out', e);
		}
	}
</script>

<Sidebar.Menu>
	<Sidebar.MenuItem>
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Sidebar.MenuButton
						{...props}
						size="lg"
						class="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
					>
						<Avatar.Root class="size-8 rounded-lg">
							<Avatar.Image src={user.avatar} alt={user.name} />
							<Avatar.Fallback class="rounded-lg">{initials}</Avatar.Fallback>
						</Avatar.Root>
						<div class="grid flex-1 text-left text-sm leading-tight">
							<span class="truncate font-medium">{user.name}</span>
							<span class="truncate text-xs text-muted-foreground">
								{user.email}
							</span>
						</div>
						<EllipsisVertical class="ml-auto size-4" />
					</Sidebar.MenuButton>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content
				class="w-(--bits-dropdown-menu-anchor-width) min-w-56 rounded-lg"
				side={sidebar.isMobile ? 'bottom' : 'right'}
				align="end"
				sideOffset={4}
			>
				<DropdownMenu.Label class="p-0 font-normal">
					<div class="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
						<Avatar.Root class="size-8 rounded-lg">
							<Avatar.Image src={user.avatar} alt={user.name} />
							<Avatar.Fallback class="rounded-lg">{initials}</Avatar.Fallback>
						</Avatar.Root>
						<div class="grid flex-1 text-left text-sm leading-tight">
							<span class="truncate font-medium">{user.name}</span>
							<span class="truncate text-xs text-muted-foreground">
								{user.email}
							</span>
						</div>
					</div>
				</DropdownMenu.Label>
				<DropdownMenu.Separator />
				<DropdownMenu.Group>
					<DropdownMenu.Item onSelect={() => goto(resolve('settings'))}>
						<CircleUser />
						Account
					</DropdownMenu.Item>
					<DropdownMenu.Item onSelect={() => goto(resolve('billing'))}>
						<CreditCard />
						Billing
					</DropdownMenu.Item>
					<DropdownMenu.Item>
						<Bell />
						Notifications
					</DropdownMenu.Item>
				</DropdownMenu.Group>
				<DropdownMenu.Separator />
				{#if isImpersonating}
					<DropdownMenu.Item onclick={handleStopImpersonating}>
						<VenetianMask />
						Stop impersonating
					</DropdownMenu.Item>
				{/if}
				<DropdownMenu.Item onclick={handleSignOut}>
					<LogOut />
					Log out
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	</Sidebar.MenuItem>
</Sidebar.Menu>
