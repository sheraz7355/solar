<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ClientPortalController extends Controller
{
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        if (Auth::guard('client')->attempt($credentials + ['is_active' => true], $request->boolean('remember'))) {
            $request->session()->regenerate();

            return redirect('/portal');
        }

        return back()->withErrors([
            'email' => 'These credentials are not valid or the account is inactive.',
        ]);
    }

    public function logout(Request $request)
    {
        Auth::guard('client')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/portal/login');
    }

    /** Projects assigned to the signed-in client, with stages and progress. */
    public function projects(Request $request)
    {
        $client = $request->user('client');

        return response()->json([
            'client' => ['name' => $client->name, 'company' => $client->company],
            'manager_whatsapp' => $this->managerWhatsappUrl(),
            'projects' => $client->crmProjects()
                ->with('stages')
                ->latest()
                ->get()
                ->map(fn ($p) => $this->present($p)),
        ]);
    }

    public function project(Request $request, int $id)
    {
        $project = $request->user('client')->crmProjects()
            ->with('stages')
            ->findOrFail($id);

        return response()->json($this->present($project));
    }

    /**
     * WhatsApp link for the portal's "Contact Manager" button, from the
     * portal_manager_whatsapp setting (local 03XXXXXXXXX or international).
     */
    private function managerWhatsappUrl(): string
    {
        $number = preg_replace('/\D+/', '', (string) (Setting::get('portal_manager_whatsapp')
            ?: Setting::get('whatsapp_default_number')
            ?: '03066575943'));

        if (str_starts_with($number, '0')) {
            $number = '92'.substr($number, 1);
        }

        return 'https://wa.me/'.$number;
    }

    private function present($project): array
    {
        return [
            'id' => $project->id,
            'title' => $project->title,
            'status' => $project->status,
            'description' => $project->description,
            'location' => $project->location,
            'start_date' => $project->start_date?->toDateString(),
            'expected_end_date' => $project->expected_end_date?->toDateString(),
            'ticker' => $project->ticker ?? [],
            'total_progress' => $project->total_progress,
            'stages' => $project->stages->map(fn ($s) => [
                'id' => $s->id,
                'name' => $s->name,
                'weight' => $s->weight,
                'progress' => $s->progress,
                'note' => $s->note,
                'completed_at' => $s->completed_at?->toDateString(),
                'media' => $s->media ?? [],
            ])->values(),
            'updated_at' => $project->updated_at?->toDateTimeString(),
        ];
    }
}
