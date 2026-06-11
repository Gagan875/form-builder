@props(['field' => []])
<div class="field-preview fb-structural">
    <h3 class="fb-title {{ $field['cssClass'] ?? '' }}">{{ $field['label'] ?? 'Form Title' }}</h3>
    @if(!empty($field['defaultValue']))
        <p class="fb-description-text">{{ $field['defaultValue'] }}</p>
    @endif
</div>
