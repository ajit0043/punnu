const stageLabels = {
  'applied': 'Applied',
  'screening': 'Screening',
  'interview': 'Interview',
  'offer': 'Offer',
  'hired': 'Hired',
  'rejected': 'Rejected',
};

const jobStatusLabels = {
  'open': 'Open',
  'draft': 'Draft',
  'closed': 'Closed',
};

const projectStatusLabels = {
  'planning': 'Planning',
  'active': 'Active',
  'on_hold': 'On hold',
  'completed': 'Completed',
};

const taskStatusLabels = {
  'todo': 'To do',
  'in_progress': 'In progress',
  'done': 'Done',
};

const priorityLabels = {
  'low': 'Low',
  'medium': 'Medium',
  'high': 'High',
  'urgent': 'Urgent',
};

const sourceLabels = {
  'linkedin': 'LinkedIn',
  'referral': 'Referral',
  'career_site': 'Career site',
  'agency': 'Agency',
  'other': 'Other',
};

String labelOf(Map<String, String> labels, dynamic value) {
  final key = value?.toString() ?? '';
  return labels[key] ?? (key.isEmpty ? '—' : key);
}

String personName(Map<String, dynamic>? person) {
  if (person == null) return 'Unassigned';
  final name = '${person['first_name'] ?? ''} ${person['last_name'] ?? ''}'.trim();
  if (name.isNotEmpty) return name;
  final fallback = person['name'] ?? person['email'];
  if (fallback == null || fallback.toString().isEmpty) return 'Unassigned';
  return fallback.toString();
}

String prettyDate(dynamic value) {
  if (value == null || value.toString().isEmpty) return '—';
  final match = RegExp(r'^(\d{4})-(\d{2})-(\d{2})').firstMatch(value.toString());
  if (match == null) return value.toString();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  final month = int.parse(match.group(2)!);
  return '${int.parse(match.group(3)!)} ${months[month - 1]} ${match.group(1)}';
}

List<Map<String, dynamic>> asMaps(dynamic data) {
  if (data is! List) return [];
  return data.map((item) => Map<String, dynamic>.from(item as Map)).toList();
}
